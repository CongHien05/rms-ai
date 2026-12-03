import { useEffect, useRef, useState, type FormEvent } from 'react'
import { apiFetch } from '../auth/session'
import { useHrData } from '../hr-workspace/useHrData'
import { displayExactHours, parseHoursInput } from '../layout/exactHours'
import { ProjectAllocationControls } from './ProjectAllocationControls'
import { ProjectWhatIfSimulation } from './ProjectWhatIfSimulation'
import { currentWeekStart } from './projectWeek'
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

function showUnits(units: string, exponent: number) {
  if (units === '0') return '0'
  const coefficient = units.replace(/0+$/, '')
  return displayExactHours(`${coefficient}e${exponent + units.length - coefficient.length}`)
}

function acceptedLink(projectId: string, weekStart: string, selection: Selection, record: DecisionRecord) {
  if (record.decision !== 'ACCEPT' || record.projectId !== projectId || record.snapshot.weekStart !== weekStart ||
    record.snapshot.employeeId !== selection.item.employeeId || record.snapshot.skillId !== selection.row.skillId) return null
  return { projectId, weekStart, skillId: selection.row.skillId, employeeId: selection.item.employeeId }
}

export function ProjectResourceOptimization({ projectId, allocations, onApplied, onDecisionSaved, onShowHistory, onRecommendation }: {
  projectId: string; allocations: Allocation[]; onApplied: (allocation: Allocation) => void
  onDecisionSaved: () => void; onShowHistory: () => void
  onRecommendation: (initial?: { skillId: string; weekStart: string; hours: string }) => void
}) {
  const { state: skills, retry: retrySkills } = useHrData<Skill[]>('/api/skills')
  const [weekStart, setWeek] = useState(currentWeekStart)
  const [demands, setDemands] = useState<Demand[]>([{ skillId: '', hours: '' }])
  const [plan, setPlan] = useState<Plan | null>(null)
  const [stale, setStale] = useState(false)
  const [status, setStatus] = useState<'idle' | 'loading' | 'error' | 'timeout'>('idle')
  const [error, setError] = useState('')
  const [selection, setSelection] = useState<Selection | null>(null)
  const [decision, setDecision] = useState<DecisionRecord | null>(null)
  const [applyNeedsReconciliation, setApplyNeedsReconciliation] = useState(false)
  const [applied, setApplied] = useState<Allocation | null>(null)
  const request = useRef<AbortController | null>(null)
  const revision = useRef(0)
  const links = useRef(new Map<string, ApplyLink>())
  const counted = useRef(new Set(allocations.map(row => row.id)))

  useEffect(() => () => request.current?.abort(), [])
  useEffect(() => {
    for (const allocation of allocations) {
      if (allocation.projectId !== projectId || counted.current.has(allocation.id)) continue
      counted.current.add(allocation.id)
      const link = links.current.get(allocation.decisionId)
      if (link) {
        setDemands(rows => subtractCommitted(rows, weekStart, link, allocation))
        setApplied(allocation)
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
  }, [allocations, decision?.id, projectId, weekStart])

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
    const day = new Date(`${weekStart}T00:00:00Z`)
    if (day.getUTCDay() !== 1 || weekStart < currentWeekStart()) {
      setError('Chọn thứ Hai của tuần hiện tại hoặc tương lai.')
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
  return <section id="project-resource-optimization" className="panel resource-optimization" aria-labelledby="optimization-title">
    <div className="section-heading"><h2 id="optimization-title">Tối ưu phân bổ</h2></div>
    <p className="muted">Tính phương án cho nhiều kỹ năng dùng chung quỹ giờ trong một tuần.</p>
    {skills.status === 'loading' && <p role="status">Đang tải kỹ năng…</p>}
    {skills.status === 'error' && <div className="feedback-panel"><p role="alert">Không tải được kỹ năng.</p>
      <button type="button" className="button button--secondary" onClick={retrySkills}>Thử lại danh mục</button></div>}
    {skills.status === 'ready' && skills.data.length === 0 && <p role="status">Chưa có kỹ năng để tối ưu.</p>}
    {skills.status === 'ready' && skills.data.length > 0 && <form onSubmit={submit} noValidate>
      <label>Tuần bắt đầu (thứ Hai)<input type="date" disabled={applyNeedsReconciliation} value={weekStart} onChange={event => {
        invalidate()
        setWeek(event.target.value)
      }} /></label>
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
    {plan && <div className="optimization-results">
      <p className="muted">Tối đa tổng giờ đáp ứng trên dữ liệu khả dụng lúc tính. Đáp ứng {showUnits(plan.totals.fulfilledUnits, plan.totals.unitExponent)} giờ · Còn thiếu {showUnits(plan.totals.unmetUnits, plan.totals.unitExponent)} giờ.</p>
      {plan.skills.map(row => <article key={row.skillId} className="feedback-panel optimization-result">
        <h3>{name(row.skillId)}</h3>
        <p>Cần {displayExactHours(row.requestedHoursExact)} giờ · Đáp ứng {displayExactHours(row.fulfilledHoursExact)} giờ · Thiếu {displayExactHours(row.unmetHoursExact)} giờ</p>
        {row.dataStates.map(state => labels[state] && <p className="muted" key={state}>{labels[state]}.</p>)}
        {row.suggestions.length === 0 && <p>Chưa có giờ hỗ trợ được đề xuất.</p>}
        {!!row.suggestions.length && <ul>{row.suggestions.map(item => <li key={item.employeeId}>
          <p><strong>{item.displayName}</strong> · {displayExactHours(item.supportHoursExact)} giờ · Đúng kỹ năng, còn {displayExactHours(item.availableHoursExact)} giờ lúc tính.</p>
          {item.whatIfContext.status === 'available' ? <button type="button" className="button button--secondary" disabled={stale || applyNeedsReconciliation}
            onClick={() => {
              if (item.whatIfContext.status === 'available') {
                setDecision(null)
                setSelection({ row, item, context: item.whatIfContext, revision: ++revision.current })
              }
            }}>Chọn mô phỏng</button> : <>
              <p>{item.whatIfContext.code === 'EXACT_HOURS_UNSUPPORTED' ? 'Số giờ chính xác này không thể chuyển nguyên vẹn sang What-if.' : 'Chưa thể mở What-if từ phương án này.'}</p>
              <button type="button" className="button button--secondary" onClick={() => recommendation(row)}>Mở đề xuất cho kỹ năng</button>
            </>}
        </li>)}</ul>}
      </article>)}
    </div>}
    {selection && !stale && <div hidden={applyNeedsReconciliation}>
      <ProjectWhatIfSimulation key={selection.revision} scenario={{
        projectId, weekStart, employeeId: selection.item.employeeId, skillId: selection.row.skillId,
        requiredHours: selection.context.requiredHours, recommendationContext: selection.context.recommendationContext,
      }} suggestedHours={selection.context.supportHours} suggestedHoursExact={selection.item.supportHoursExact}
      employeeName={selection.item.displayName} skillName={name(selection.row.skillId)} fixedHours initiallyStale={false}
      onSimulationStarted={() => setDecision(null)}
      onDecisionSaved={record => {
        onDecisionSaved()
        const link = acceptedLink(projectId, weekStart, selection, record)
        if (link) links.current.set(record.id, link)
        setDecision(link ? record : null)
      }} onShowHistory={onShowHistory} />
    </div>}
    {decision && (!stale || applyNeedsReconciliation) && <ProjectAllocationControls key={decision.id} projectId={projectId}
      decisionId={decision.id} applied={false} onApplied={onApplied}
      onStateChanged={next => setApplyNeedsReconciliation(
        next.status === 'pending' || next.status === 'unconfirmed' || next.status === 'not_observed',
      )} />}
  </section>
}
