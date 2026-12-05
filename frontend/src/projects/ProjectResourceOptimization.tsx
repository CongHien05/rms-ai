import { useEffect, useRef, useState, type FormEvent } from 'react'
import { apiFetch } from '../auth/session'
import { useHrData } from '../hr-workspace/useHrData'
import { displayExactHours, parseHoursInput, summarizeHourUnits } from '../layout/exactHours'
import { formatCalendarDate } from '../layout/formatCalendarDate'
import { ProjectAllocationControls } from './ProjectAllocationControls'
import { createPortal } from 'react-dom'
import { CapacityBar } from './CapacityBar'
import { ProjectWhatIfSimulation, WhatIfSteps } from './ProjectWhatIfSimulation'
import { currentWeekStart, isPlanningWeek, lastPlanningWeek } from './projectWeek'
import { subtractCommitted, type ApplyLink, type Demand } from './optimizationDraft'
import type { Allocation } from './allocationRequest'
import type { DecisionRecord } from './decisionRequest'

type Skill = { id: string; name: string }
type Context = { status: 'available'; requiredHours: number; supportHours: number; recommendationContext: string }
type Suggestion = { employeeId: string; displayName: string; availableHoursExact: string; supportHoursExact: string;
  whatIfContext: Context | { status: 'unavailable'; code: string } }
type SkillPlan = { skillId: string; requestedHoursExact: string; fulfilledHoursExact: string;
  unmetHoursExact: string; dataStates: string[]; suggestions: Suggestion[] }
type Plan = { projectId: string; weekStart: string; optimality: 'TOTAL_FULFILLED_HOURS';
  totals: { unitExponent: number; fulfilledUnits: string; unmetUnits: string }; skills: SkillPlan[] }
type Selection = { row: SkillPlan; item: Suggestion; context: Context; revision: number }

const labels: Record<string, string> = {
  NO_ELIGIBLE_EMPLOYEE: 'Không có nhân sự đúng kỹ năng',
  MISSING: 'Có nhân sự chưa khai báo giờ đúng tuần',
  EXHAUSTED: 'Có nhân sự đã hết quỹ giờ',
  OVER_ALLOCATED: 'Có nhân sự vượt quỹ giờ',
}

const percent = new Intl.NumberFormat('vi-VN', { style: 'percent', maximumFractionDigits: 1 })

function acceptedLink(projectId: string, weekStart: string, selection: Selection, record: DecisionRecord) {
  if (record.decision !== 'ACCEPT' || record.projectId !== projectId || record.snapshot.weekStart !== weekStart ||
    record.snapshot.employeeId !== selection.item.employeeId || record.snapshot.skillId !== selection.row.skillId) return null
  return { projectId, weekStart, skillId: selection.row.skillId, employeeId: selection.item.employeeId,
    employeeName: selection.item.displayName }
}

export function ProjectResourceOptimization({ projectId, allocations, onApplied, onDecisionSaved, onShowHistory, onRecommendation,
  workflowTarget, onOpenWorkflow, onReturnToResources, weekStart, onWeekChange, applyNeedsReconciliation, setApplyNeedsReconciliation }: {
  projectId: string; allocations: Allocation[]; onApplied: (allocation: Allocation) => void
  onDecisionSaved: () => void; onShowHistory: () => void
  onRecommendation: (initial?: { skillId: string; weekStart: string; hours: string }) => void
  workflowTarget: HTMLElement | null; onOpenWorkflow: () => void; onReturnToResources: () => void
  weekStart: string; onWeekChange: (week: string) => void
  applyNeedsReconciliation: boolean; setApplyNeedsReconciliation: (value: boolean) => void
}) {
  const { state: skills, retry: retrySkills } = useHrData<Skill[]>('/api/skills')
  const [demands, setDemands] = useState<Demand[]>([{ skillId: '', hours: '' }])
  const [plan, setPlan] = useState<Plan | null>(null)
  const [stale, setStale] = useState(false)
  const [status, setStatus] = useState<'idle' | 'loading' | 'error' | 'timeout'>('idle')
  const [error, setError] = useState('')
  const [selection, setSelection] = useState<Selection | null>(null)
  const [decision, setDecision] = useState<DecisionRecord | null>(null)
  const [applied, setApplied] = useState<(Allocation & { employeeName: string }) | null>(null)
  const request = useRef<AbortController | null>(null)
  const revision = useRef(0)
  const links = useRef(new Map<string, ApplyLink & { employeeName: string }>())
  const counted = useRef(new Set(allocations.map(row => row.id)))

  useEffect(() => () => request.current?.abort(), [])
  useEffect(() => {
    for (const allocation of allocations) {
      if (allocation.projectId !== projectId || counted.current.has(allocation.id)) continue
      counted.current.add(allocation.id)
      const link = links.current.get(allocation.decisionId)
      if (link) {
        setDemands(rows => subtractCommitted(rows, weekStart, link, allocation))
        setApplied({ ...allocation, employeeName: allocation.employeeId === link.employeeId ? link.employeeName : allocation.employeeId })
      }
      if (allocation.weekStart === weekStart) {
        request.current?.abort()
        request.current = null
        setStatus('idle')
        setStale(true)
        setSelection(null)
        if (decision?.id === allocation.decisionId) {
          setApplyNeedsReconciliation(false)
          setDecision(null)
        }
      }
    }
  }, [allocations, decision?.id, projectId, setApplyNeedsReconciliation, weekStart])

  function invalidate() {
    request.current?.abort()
    request.current = null
    setStatus('idle')
    setError('')
    setPlan(null)
    setSelection(null)
    setDecision(null)
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (request.current || applyNeedsReconciliation) return
    setError('')
    const submitted = demands.map(({ skillId, hours }) => ({ skillId, requestedHoursExact: parseHoursInput(hours.trim().replace(',', '.')) }))
    if (!isPlanningWeek(weekStart)) {
      setError('Chọn thứ Hai trong tuần hiện tại hoặc ba tuần tiếp theo.')
      return
    }
    if (!submitted.length || submitted.some(row => !row.skillId || !row.requestedHoursExact) ||
        new Set(submitted.map(row => row.skillId)).size !== submitted.length) {
      setError('Mỗi dòng cần một kỹ năng riêng và số giờ dương hợp lệ.')
      return
    }
    const controller = new AbortController()
    request.current = controller
    setSelection(null)
    setDecision(null)
    setPlan(null)
    setStatus('loading')
    const deadline = setTimeout(() => {
      if (request.current !== controller) return
      request.current = null
      controller.abort()
      setStatus('timeout')
      setError('Chưa nhận được phản hồi. Hãy thử lại hoặc mở đề xuất nhân sự.')
    }, 10_000)
    try {
      const response = await apiFetch(`/api/projects/${projectId}/resource-optimizations`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: controller.signal,
        body: JSON.stringify({ weekStart, demands: submitted }),
      })
      const body = await response.json()
      if (request.current !== controller) return
      if (!response.ok) {
        setStatus(body?.code === 'OPTIMIZATION_TIMEOUT' ? 'timeout' : 'error')
        setError(typeof body?.message === 'string' ? body.message : 'Không thể tính phương án. Hãy kiểm tra dữ liệu rồi thử lại.')
        return
      }
      if (body.projectId !== projectId || body.weekStart !== weekStart || !Array.isArray(body.skills) ||
          body.optimality !== 'TOTAL_FULFILLED_HOURS') throw new Error('Invalid optimization response.')
      setPlan(body as Plan)
      setStale(false)
      setStatus('idle')
    } catch {
      if (request.current === controller) {
        setStatus('error')
        setError('Không tải được phương án. Hãy thử lại hoặc mở đề xuất nhân sự.')
      }
    } finally {
      clearTimeout(deadline)
      if (request.current === controller) request.current = null
    }
  }

  function recommendation(row?: SkillPlan) {
    const demand = demands.find(item => row ? item.skillId === row.skillId : item.skillId !== '')
    const hours = demand?.hours.trim().replace(',', '.') ?? ''
    const exact = parseHoursInput(hours)
    const representable = exact && parseHoursInput(String(Number(hours))) === exact
    onRecommendation(demand ? { ...demand, weekStart, hours: representable ? hours : '' } : undefined)
  }

  const name = (id: string) => skills.status === 'ready' ? skills.data.find(skill => skill.id === id)?.name ?? id : id
  const summary = plan && summarizeHourUnits(plan.totals.fulfilledUnits, plan.totals.unmetUnits, plan.totals.unitExponent)
  const canShowApply = !!decision && (!stale || applyNeedsReconciliation)
  return <section id="project-resource-optimization" className="panel resource-optimization" aria-labelledby="optimization-title">
    <div className="section-heading"><h2 id="optimization-title">Tối ưu phân bổ</h2></div>
    <p className="muted">Tính phương án cho nhiều kỹ năng dùng chung quỹ giờ trong một tuần.</p>
    {skills.status === 'loading' && <p role="status">Đang tải kỹ năng…</p>}
    {skills.status === 'error' && <div className="feedback-panel"><p role="alert">Không tải được kỹ năng.</p>
      <button type="button" className="button button--secondary" onClick={retrySkills}>Thử lại danh mục</button></div>}
    {skills.status === 'ready' && skills.data.length === 0 && <p role="status">Chưa có kỹ năng để tối ưu.</p>}
    {skills.status === 'ready' && skills.data.length > 0 && <form onSubmit={submit} noValidate>
      <div className="optimization-fields">
      <label>Tuần bắt đầu (thứ Hai)<input type="date" min={currentWeekStart()} max={lastPlanningWeek()}
        disabled={applyNeedsReconciliation} value={weekStart} onChange={event => onWeekChange(event.target.value)} /></label>
      <div className="optimization-demands">
        {demands.map((row, index) => <div className="optimization-demand" key={index}>
          <label>Kỹ năng {index + 1}<select disabled={applyNeedsReconciliation} value={row.skillId} onChange={event => {
            invalidate()
            const value = event.target.value
            setDemands(rows => rows.map((item, i) => i === index ? { ...item, skillId: value } : item))
          }}><option value="">Chọn kỹ năng</option>
            {skills.data.filter(skill => skill.id === row.skillId || !demands.some(item => item.skillId === skill.id))
              .map(skill => <option key={skill.id} value={skill.id}>{skill.name}</option>)}
          </select></label>
          <label>Giờ cần {index + 1}<input type="text" inputMode="decimal" disabled={applyNeedsReconciliation} value={row.hours} onChange={event => {
            invalidate()
            const value = event.target.value
            setDemands(rows => rows.map((item, i) => i === index ? { ...item, hours: value } : item))
          }} /></label>
          <button type="button" className="button button--secondary" disabled={applyNeedsReconciliation} aria-label={`Xóa nhu cầu ${index + 1}`} onClick={() => {
            invalidate()
            setDemands(rows => rows.filter((_, i) => i !== index))
          }}>Xóa</button>
        </div>)}
      </div>
      </div>
      <div className="row-actions">
        <button type="button" className="button button--secondary" disabled={applyNeedsReconciliation || demands.length >= Math.min(30, skills.data.length)}
          onClick={() => { invalidate(); setDemands(rows => [...rows, { skillId: '', hours: '' }]) }}>Thêm nhu cầu</button>
        <button type="submit" className="button button--primary" disabled={status === 'loading' || applyNeedsReconciliation || !demands.length}>
          {stale ? 'Xác nhận nhu cầu và tính lại' : status === 'timeout' || status === 'error' ? 'Thử lại tối ưu' : 'Tính phương án'}
        </button>
      </div>
    </form>}
    {status === 'loading' && <p role="status">Đang tính phương án…</p>}
    {error && <p role="alert" className="field-error">{error}</p>}
    {(status === 'error' || status === 'timeout') && <button type="button" className="button button--secondary" onClick={() => recommendation()}>Mở đề xuất nhân sự</button>}
    {applied && <p role="status">Đã ghi nhận {displayExactHours(applied.hoursExact)} giờ cho {name(applied.skillId)}.</p>}
    {stale && <p role="status">Quỹ giờ đã thay đổi. Kiểm tra nhu cầu còn lại và xác nhận tính lại.</p>}
    {plan && <div className="optimization-results resource-results">
      <div className="resource-results__heading"><h3>Tổng hợp phương án</h3></div>
      {summary && <dl className="overview-metrics optimization-summary" aria-label="Tổng số giờ của phương án">
        <div><dt>Tổng giờ cần</dt><dd>{summary.requested} <small>giờ</small></dd></div>
        <div><dt>Đáp ứng</dt><dd>{summary.fulfilled} <small>giờ</small></dd></div>
        <div><dt>Còn thiếu</dt><dd>{summary.unmet} <small>giờ</small></dd></div>
        {summary.ratio !== null && <div><dt>Tỷ lệ đáp ứng</dt><dd>{percent.format(summary.ratio)}</dd>
          <CapacityBar total={1} value={summary.ratio} label="Giờ đáp ứng trên tổng giờ cần" /></div>}
      </dl>}
      {plan.skills.map(row => <article key={row.skillId} className="panel optimization-result">
        <div className="optimization-result__heading"><h3>{name(row.skillId)}</h3>
          <p>Cần {displayExactHours(row.requestedHoursExact)} giờ · Đáp ứng {displayExactHours(row.fulfilledHoursExact)} giờ · Thiếu {displayExactHours(row.unmetHoursExact)} giờ</p></div>
        {row.dataStates.map(state => labels[state] && <p className="muted" key={state}>{labels[state]}.</p>)}
        {row.suggestions.length === 0 && <p>Chưa có giờ hỗ trợ được đề xuất.</p>}
        {!!row.suggestions.length && <table className="table resource-table" role="table" aria-label={`Quỹ giờ cho kỹ năng ${name(row.skillId)}`}>
          <thead role="rowgroup"><tr role="row">
            <th scope="col" role="columnheader">Nhân sự</th><th scope="col" role="columnheader">Khả dụng lúc tính</th>
            <th scope="col" role="columnheader">Đề xuất đáp ứng</th><th scope="col" role="columnheader">Thao tác</th>
          </tr></thead>
          <tbody role="rowgroup">{row.suggestions.map(item => <tr role="row" key={item.employeeId}>
          <th scope="row" role="rowheader">{item.displayName}</th>
          <td role="cell" data-label="Khả dụng">{displayExactHours(item.availableHoursExact)} giờ</td>
          <td role="cell" data-label="Đề xuất đáp ứng">{displayExactHours(item.supportHoursExact)} giờ</td>
          <td role="cell">
          {item.whatIfContext.status === 'available' ? <button type="button" className="button button--secondary" disabled={stale || applyNeedsReconciliation}
            onClick={() => {
              if (item.whatIfContext.status === 'available') {
                setDecision(null)
                setSelection({ row, item, context: item.whatIfContext, revision: ++revision.current })
                onOpenWorkflow()
              }
            }}>Chọn mô phỏng</button> : <>
              <p>{item.whatIfContext.code === 'EXACT_HOURS_UNSUPPORTED' ? 'Số giờ chính xác này không thể chuyển nguyên vẹn sang What-if.' : 'Chưa thể mở What-if từ phương án này.'}</p>
              <button type="button" className="button button--secondary" onClick={() => recommendation(row)}>Mở đề xuất cho kỹ năng</button>
            </>}
          </td>
        </tr>)}</tbody></table>}
      </article>)}
    </div>}
    {workflowTarget && (selection || decision || applied) && createPortal(<>
    {canShowApply && <div>
      <WhatIfSteps current={4} includesApply />
      <section className="panel workflow-apply" aria-label="Áp dụng phân bổ">
        <div><h2>Đã lưu quyết định chấp nhận</h2>
          <p>Quyết định này chưa cập nhật quỹ giờ thực tế. Dùng Áp dụng phân bổ để ghi phân bổ.</p></div>
        <ProjectAllocationControls key={decision.id} projectId={projectId} decisionId={decision.id} applied={false} onApplied={onApplied}
          onStateChanged={next => setApplyNeedsReconciliation(
            next.status === 'pending' || next.status === 'unconfirmed' || next.status === 'not_observed',
          )} />
      </section>
    </div>}
    {selection && !stale && <div hidden={applyNeedsReconciliation}>
      <ProjectWhatIfSimulation key={selection.revision} scenario={{
        projectId, weekStart, employeeId: selection.item.employeeId, skillId: selection.row.skillId,
        requiredHours: selection.context.requiredHours, recommendationContext: selection.context.recommendationContext,
      }} suggestedHours={selection.context.supportHours} suggestedHoursExact={selection.item.supportHoursExact}
      employeeName={selection.item.displayName} skillName={name(selection.row.skillId)} fixedHours initiallyStale={false}
      includesApply showApply={canShowApply}
      onSimulationStarted={() => setDecision(null)}
      onDecisionSaved={record => {
        onDecisionSaved()
        const link = acceptedLink(projectId, weekStart, selection, record)
        if (link) links.current.set(record.id, link)
        setDecision(link ? record : null)
      }} onShowHistory={onShowHistory} />
    </div>}
    {applied && !selection && !decision && <div>
      <WhatIfSteps current={5} includesApply />
      <section className="panel allocation-receipt" aria-label="Kết quả áp dụng">
        <h2 role="status">Đã áp dụng phân bổ</h2>
        <dl className="overview-metrics">
          <div><dt>Nhân sự</dt><dd>{applied.employeeName}</dd></div>
          <div><dt>Kỹ năng</dt><dd>{name(applied.skillId)}</dd></div>
          <div><dt>Số giờ đã áp dụng</dt><dd>{displayExactHours(applied.hoursExact)} giờ</dd></div>
          <div><dt>Tuần phân bổ</dt><dd>{formatCalendarDate(applied.weekStart)}</dd></div>
        </dl>
        <div className="action-group">
          <button type="button" className="button button--primary" onClick={onShowHistory}>Mở lịch sử</button>
          <button type="button" className="button button--secondary" onClick={onReturnToResources}>Quay lại nguồn lực</button>
        </div>
      </section>
    </div>}
    {stale && <p className="feedback-panel" role="status">Quỹ giờ đã thay đổi. Kiểm tra nhu cầu còn lại và tính lại ở Nguồn lực.</p>}
    </>, workflowTarget)}
  </section>
}
