import { useEffect, useRef, useState, type FormEvent } from 'react'
import { apiFetch } from '../auth/session'
import {
  Avatar,
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  DataTable,
  EmptyState,
  ErrorState,
  Field,
  Input,
  KpiCard,
  ProgressBar,
  Select,
  Skeleton,
  StatusBadge,
} from '../components/ui'
import { useHrData } from '../hr-workspace/useHrData'
import { displayExactHours, parseHoursInput, summarizeHourUnits } from '../layout/exactHours'
import { formatCalendarDate } from '../layout/formatCalendarDate'
import { ProjectAllocationControls } from './ProjectAllocationControls'
import { createPortal } from 'react-dom'
import { ProjectWhatIfSimulation, WhatIfSteps } from './ProjectWhatIfSimulation'
import { currentWeekStart, isPlanningWeek } from './projectWeek'
import { subtractCommitted, type ApplyLink, type Demand } from './optimizationDraft'
import type { Allocation } from './allocationRequest'
import type { DecisionRecord } from './decisionRequest'
import { WeekSelectorBar } from './WeekSelectorBar'

type Skill = { id: string; name: string }
type Context = { status: 'available'; requiredHours: number; supportHours: number; recommendationContext: string }
type Suggestion = {
  employeeId: string
  displayName: string
  availableHoursExact: string
  supportHoursExact: string
  whatIfContext: Context | { status: 'unavailable'; code: string }
}
type SkillPlan = {
  skillId: string
  requestedHoursExact: string
  fulfilledHoursExact: string
  unmetHoursExact: string
  dataStates: string[]
  suggestions: Suggestion[]
}
type Plan = {
  projectId: string
  weekStart: string
  optimality: 'TOTAL_FULFILLED_HOURS'
  totals: { unitExponent: number; fulfilledUnits: string; unmetUnits: string }
  skills: SkillPlan[]
}
type Selection = { row: SkillPlan; item: Suggestion; context: Context; revision: number }

const labels: Record<string, { text: string; tone: 'warning' | 'neutral' }> = {
  NO_ELIGIBLE_EMPLOYEE: { text: 'Không có nhân sự đúng kỹ năng', tone: 'neutral' },
  MISSING: { text: 'Có nhân sự chưa khai báo giờ đúng tuần', tone: 'warning' },
  EXHAUSTED: { text: 'Có nhân sự đã hết quỹ giờ', tone: 'neutral' },
  OVER_ALLOCATED: { text: 'Có nhân sự vượt quỹ giờ', tone: 'warning' },
}

const percent = new Intl.NumberFormat('vi-VN', { style: 'percent', maximumFractionDigits: 1 })

function acceptedLink(projectId: string, weekStart: string, selection: Selection, record: DecisionRecord) {
  if (
    record.decision !== 'ACCEPT' ||
    record.projectId !== projectId ||
    record.snapshot.weekStart !== weekStart ||
    record.snapshot.employeeId !== selection.item.employeeId ||
    record.snapshot.skillId !== selection.row.skillId
  ) {
    return null
  }
  return {
    projectId,
    weekStart,
    skillId: selection.row.skillId,
    employeeId: selection.item.employeeId,
    employeeName: selection.item.displayName,
  }
}

export function ProjectResourceOptimization({
  projectId,
  allocations,
  onApplied,
  onDecisionSaved,
  onShowHistory,
  onRecommendation,
  workflowTarget,
  onOpenWorkflow,
  onReturnToResources,
  weekStart,
  onWeekChange,
  applyNeedsReconciliation,
  setApplyNeedsReconciliation,
}: {
  projectId: string
  allocations: Allocation[]
  onApplied: (allocation: Allocation) => void
  onDecisionSaved: () => void
  onShowHistory: () => void
  onRecommendation: (initial?: { skillId: string; weekStart: string; hours: string }) => void
  workflowTarget: HTMLElement | null
  onOpenWorkflow: () => void
  onReturnToResources: () => void
  weekStart: string
  onWeekChange: (week: string) => void
  applyNeedsReconciliation: boolean
  setApplyNeedsReconciliation: (value: boolean) => void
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
        setApplied({
          ...allocation,
          employeeName: allocation.employeeId === link.employeeId ? link.employeeName : allocation.employeeId,
        })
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
    const submitted = demands.map(({ skillId, hours }) => ({
      skillId,
      requestedHoursExact: parseHoursInput(hours.trim().replace(',', '.')),
    }))
    if (!isPlanningWeek(weekStart)) {
      setError('Chọn thứ Hai trong tuần hiện tại hoặc ba tuần tiếp theo.')
      return
    }
    if (
      !submitted.length ||
      submitted.some(row => !row.skillId || !row.requestedHoursExact) ||
      new Set(submitted.map(row => row.skillId)).size !== submitted.length
    ) {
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
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({ weekStart, demands: submitted }),
      })
      const body = await response.json()
      if (request.current !== controller) return
      if (!response.ok) {
        setStatus(body?.code === 'OPTIMIZATION_TIMEOUT' ? 'timeout' : 'error')
        setError(
          typeof body?.message === 'string'
            ? body.message
            : 'Không thể tính phương án. Hãy kiểm tra dữ liệu rồi thử lại.',
        )
        return
      }
      if (
        body.projectId !== projectId ||
        body.weekStart !== weekStart ||
        !Array.isArray(body.skills) ||
        body.optimality !== 'TOTAL_FULFILLED_HOURS'
      ) {
        throw new Error('Invalid optimization response.')
      }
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
    const demand = demands.find(item => (row ? item.skillId === row.skillId : item.skillId !== ''))
    const hours = demand?.hours.trim().replace(',', '.') ?? ''
    const exact = parseHoursInput(hours)
    const representable = exact && parseHoursInput(String(Number(hours))) === exact
    onRecommendation(demand ? { ...demand, weekStart, hours: representable ? hours : '' } : undefined)
  }

  const name = (id: string) =>
    skills.status === 'ready' ? skills.data.find(skill => skill.id === id)?.name ?? id : id
  const summary =
    plan && summarizeHourUnits(plan.totals.fulfilledUnits, plan.totals.unmetUnits, plan.totals.unitExponent)
  const canShowApply = !!decision && (!stale || applyNeedsReconciliation)

  return (
    <Card ariaLabelledBy="optimization-title">
      <div id="project-resource-optimization" className="resource-optimization">
        <CardHeader
          titleId="optimization-title"
          title="Tối ưu phân bổ đa kỹ năng (trong 1 tuần)"
          subtitle="Tính phương án đáp ứng tối đa tổng giờ khi nhiều kỹ năng dùng chung quỹ giờ trong một tuần."
          actions={<Badge tone="info">Phạm vi giải tối ưu: 1 tuần</Badge>}
        />
        <CardBody>
          <div style={{ display: 'grid', gap: 16 }}>
            {skills.status === 'loading' && <Skeleton height={48} />}
            {skills.status === 'error' && (
              <ErrorState message="Không tải được kỹ năng." retryLabel="Thử lại danh mục" onRetry={retrySkills} />
            )}
            {skills.status === 'ready' && skills.data.length === 0 && (
              <EmptyState icon="skill" title="Chưa có kỹ năng để tối ưu" />
            )}
            {skills.status === 'ready' && skills.data.length > 0 && (
              <form className="resource-filter-box" onSubmit={submit} noValidate>
                <WeekSelectorBar
                  value={weekStart || currentWeekStart()}
                  onChange={onWeekChange}
                  disabled={applyNeedsReconciliation}
                />

                <div className="optimization-demands">
                  {demands.map((row, index) => (
                    <div className="optimization-demand" key={index}>
                      <Field label={`Kỹ năng ${index + 1}`} htmlFor={`opt-skill-${index}`}>
                        <Select
                          id={`opt-skill-${index}`}
                          disabled={applyNeedsReconciliation}
                          value={row.skillId}
                          onChange={event => {
                            invalidate()
                            const value = event.target.value
                            setDemands(rows =>
                              rows.map((item, i) => (i === index ? { ...item, skillId: value } : item)),
                            )
                          }}
                        >
                          <option value="">Chọn kỹ năng…</option>
                          {skills.data
                            .filter(
                              skill =>
                                skill.id === row.skillId || !demands.some(item => item.skillId === skill.id),
                            )
                            .map(skill => (
                              <option key={skill.id} value={skill.id}>
                                {skill.name}
                              </option>
                            ))}
                        </Select>
                      </Field>

                      <Field label={`Giờ cần ${index + 1}`} htmlFor={`opt-hours-${index}`}>
                        <Input
                          id={`opt-hours-${index}`}
                          type="text"
                          inputMode="decimal"
                          placeholder="Ví dụ: 8"
                          disabled={applyNeedsReconciliation}
                          value={row.hours}
                          onChange={event => {
                            invalidate()
                            const value = event.target.value
                            setDemands(rows =>
                              rows.map((item, i) => (i === index ? { ...item, hours: value } : item)),
                            )
                          }}
                        />
                      </Field>

                      <Button
                        variant="ghost"
                        size="sm"
                        iconLeft="x"
                        disabled={applyNeedsReconciliation}
                        aria-label={`Xóa nhu cầu ${index + 1}`}
                        onClick={() => {
                          invalidate()
                          setDemands(rows => rows.filter((_, i) => i !== index))
                        }}
                      >
                        Xóa
                      </Button>
                    </div>
                  ))}
                </div>

                <div className="action-group" style={{ justifyContent: 'space-between' }}>
                  <Button
                    variant="secondary"
                    size="sm"
                    iconLeft="plus"
                    disabled={applyNeedsReconciliation || demands.length >= Math.min(30, skills.data.length)}
                    onClick={() => {
                      invalidate()
                      setDemands(rows => [...rows, { skillId: '', hours: '' }])
                    }}
                  >
                    Thêm nhu cầu
                  </Button>
                  <Button
                    type="submit"
                    variant="primary"
                    iconLeft="sliders"
                    loading={status === 'loading'}
                    disabled={applyNeedsReconciliation || !demands.length}
                  >
                    {stale
                      ? 'Xác nhận nhu cầu và tính lại'
                      : status === 'timeout' || status === 'error'
                        ? 'Thử lại tối ưu'
                        : 'Tính phương án'}
                  </Button>
                </div>
              </form>
            )}

            {status === 'loading' && <p className="muted" role="status">Đang tính phương án tối ưu…</p>}
            {error && (
              <div className="ui-alert ui-alert--error">
                <span role="alert">{error}</span>
                <Button variant="secondary" size="sm" onClick={() => recommendation()}>
                  Mở đề xuất nhân sự
                </Button>
              </div>
            )}

            {applied && (
              <div className="ui-alert ui-alert--success" role="status">
                <span>
                  Đã ghi nhận <strong>{displayExactHours(applied.hoursExact)} giờ</strong> cho kỹ năng{' '}
                  <strong>{name(applied.skillId)}</strong>.
                </span>
              </div>
            )}

            {stale && (
              <div className="ui-alert ui-alert--warning" role="status">
                <span>Quỹ giờ đã thay đổi. Kiểm tra nhu cầu còn lại và xác nhận tính lại.</span>
              </div>
            )}

            {plan && (
              <div className="optimization-results">
                {summary && (
                  <div className="sprint-kpi-row" aria-label="Tổng số giờ của phương án">
                    <KpiCard label="Tổng giờ cần" value={`${summary.requested} giờ`} icon="clock" />
                    <KpiCard label="Đáp ứng được" value={`${summary.fulfilled} giờ`} icon="check" tone="success" />
                    <KpiCard
                      label="Còn thiếu"
                      value={`${summary.unmet} giờ`}
                      icon="alert"
                      tone={summary.unmet !== '0' ? 'warning' : 'neutral'}
                    />
                    {summary.ratio !== null && (
                      <KpiCard
                        label="Tỷ lệ đáp ứng"
                        value={percent.format(summary.ratio)}
                        meta={
                          <ProgressBar
                            value={summary.ratio * 100}
                            max={100}
                            label="Giờ đáp ứng trên tổng giờ cần"
                            tone={summary.ratio === 1 ? 'success' : 'primary'}
                          />
                        }
                        icon="pulse"
                        tone="primary"
                      />
                    )}
                  </div>
                )}

                {plan.skills.map(row => (
                  <Card key={row.skillId} ariaLabel={`Phương án kỹ năng ${name(row.skillId)}`}>
                    <CardHeader
                      title={name(row.skillId)}
                      subtitle={
                        <span className="tabular-nums">
                          Cần <strong>{displayExactHours(row.requestedHoursExact)}</strong> giờ · Đáp ứng{' '}
                          <strong>{displayExactHours(row.fulfilledHoursExact)}</strong> giờ · Thiếu{' '}
                          <strong>{displayExactHours(row.unmetHoursExact)}</strong> giờ
                        </span>
                      }
                      actions={
                        <div className="action-group">
                          {row.dataStates.map(
                            st =>
                              labels[st] && (
                                <StatusBadge key={st} tone={labels[st].tone} label={labels[st].text} />
                              ),
                          )}
                        </div>
                      }
                    />
                    {row.suggestions.length === 0 ? (
                      <CardBody>
                        <p className="muted">Chưa có giờ hỗ trợ được đề xuất cho kỹ năng này.</p>
                      </CardBody>
                    ) : (
                      <DataTable ariaLabel={`Quỹ giờ cho kỹ năng ${name(row.skillId)}`} className="resource-table">
                        <thead>
                          <tr>
                            <th scope="col">Nhân sự</th>
                            <th scope="col">Khả dụng lúc tính</th>
                            <th scope="col">Đề xuất đáp ứng</th>
                            <th scope="col" className="text-right">Thao tác</th>
                          </tr>
                        </thead>
                        <tbody>
                          {row.suggestions.map(item => (
                            <tr key={item.employeeId}>
                              <th scope="row">
                                <div className="action-group">
                                  <Avatar name={item.displayName} size="sm" />
                                  <span>{item.displayName}</span>
                                </div>
                              </th>
                              <td data-label="Khả dụng" className="tabular-nums nowrap">
                                {displayExactHours(item.availableHoursExact)} giờ
                              </td>
                              <td data-label="Đề xuất đáp ứng" className="tabular-nums nowrap">
                                <strong>{displayExactHours(item.supportHoursExact)} giờ</strong>
                              </td>
                              <td className="text-right nowrap">
                                {item.whatIfContext.status === 'available' ? (
                                  <Button
                                    variant="secondary"
                                    size="sm"
                                    iconRight="arrow"
                                    disabled={stale || applyNeedsReconciliation}
                                    onClick={() => {
                                      if (item.whatIfContext.status === 'available') {
                                        setDecision(null)
                                        setSelection({
                                          row,
                                          item,
                                          context: item.whatIfContext,
                                          revision: ++revision.current,
                                        })
                                        onOpenWorkflow()
                                      }
                                    }}
                                  >
                                    Chọn mô phỏng
                                  </Button>
                                ) : (
                                  <div className="action-group" style={{ justifyContent: 'flex-end' }}>
                                    <span className="muted">
                                      {item.whatIfContext.code === 'EXACT_HOURS_UNSUPPORTED'
                                        ? 'Số giờ chính xác này không chuyển nguyên vẹn sang What-if.'
                                        : 'Chưa thể mở What-if.'}
                                    </span>
                                    <Button variant="secondary" size="sm" onClick={() => recommendation(row)}>
                                      Mở đề xuất
                                    </Button>
                                  </div>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </DataTable>
                    )}
                  </Card>
                ))}
              </div>
            )}
          </div>
        </CardBody>

        {workflowTarget &&
          (selection || decision || applied) &&
          createPortal(
            <>
              {canShowApply && (
                <div style={{ display: 'grid', gap: 12 }}>
                  <WhatIfSteps current={4} includesApply />
                  <Card ariaLabel="Áp dụng phân bổ">
                    <CardBody>
                      <div className="workflow-apply-banner">
                        <div>
                          <h2>Đã lưu quyết định chấp nhận (ACCEPT)</h2>
                          <p className="muted">
                            Quyết định này chưa tự cập nhật quỹ giờ thực tế. Xác nhận <strong>Áp dụng phân bổ</strong> để ghi nhận vào tuần làm việc.
                          </p>
                        </div>
                        <ProjectAllocationControls
                          key={decision.id}
                          projectId={projectId}
                          decisionId={decision.id}
                          applied={false}
                          onApplied={onApplied}
                          onStateChanged={next =>
                            setApplyNeedsReconciliation(
                              next.status === 'pending' ||
                                next.status === 'unconfirmed' ||
                                next.status === 'not_observed',
                            )
                          }
                        />
                      </div>
                    </CardBody>
                  </Card>
                </div>
              )}

              {selection && !stale && (
                <div hidden={applyNeedsReconciliation}>
                  <ProjectWhatIfSimulation
                    key={selection.revision}
                    scenario={{
                      projectId,
                      weekStart,
                      employeeId: selection.item.employeeId,
                      skillId: selection.row.skillId,
                      requiredHours: selection.context.requiredHours,
                      recommendationContext: selection.context.recommendationContext,
                    }}
                    suggestedHours={selection.context.supportHours}
                    suggestedHoursExact={selection.item.supportHoursExact}
                    employeeName={selection.item.displayName}
                    skillName={name(selection.row.skillId)}
                    fixedHours
                    initiallyStale={false}
                    includesApply
                    showApply={canShowApply}
                    onSimulationStarted={() => setDecision(null)}
                    onDecisionSaved={record => {
                      onDecisionSaved()
                      const link = acceptedLink(projectId, weekStart, selection, record)
                      if (link) links.current.set(record.id, link)
                      setDecision(link ? record : null)
                    }}
                    onShowHistory={onShowHistory}
                  />
                </div>
              )}

              {applied && !selection && !decision && (
                <div style={{ display: 'grid', gap: 12 }}>
                  <WhatIfSteps current={5} includesApply />
                  <Card ariaLabel="Kết quả áp dụng">
                    <CardBody>
                      <div className="allocation-receipt-box">
                        <div className="action-group" style={{ justifyContent: 'space-between' }}>
                          <h2 role="status">Đã áp dụng phân bổ thành công</h2>
                          <StatusBadge tone="success" label="APPLIED" />
                        </div>
                        <dl className="risk-meta-grid">
                          <div className="risk-meta-item">
                            <dt>Nhân sự</dt>
                            <dd>{applied.employeeName}</dd>
                          </div>
                          <div className="risk-meta-item">
                            <dt>Kỹ năng</dt>
                            <dd>{name(applied.skillId)}</dd>
                          </div>
                          <div className="risk-meta-item">
                            <dt>Số giờ đã áp dụng</dt>
                            <dd className="tabular-nums">{displayExactHours(applied.hoursExact)} giờ</dd>
                          </div>
                          <div className="risk-meta-item">
                            <dt>Tuần phân bổ</dt>
                            <dd>{formatCalendarDate(applied.weekStart)}</dd>
                          </div>
                        </dl>
                        <div className="action-group">
                          <Button variant="primary" onClick={onShowHistory}>
                            Mở lịch sử
                          </Button>
                          <Button variant="secondary" onClick={onReturnToResources}>
                            Quay lại nguồn lực
                          </Button>
                        </div>
                      </div>
                    </CardBody>
                  </Card>
                </div>
              )}

              {stale && (
                <div className="ui-alert ui-alert--warning" role="status">
                  <span>Quỹ giờ đã thay đổi. Kiểm tra nhu cầu còn lại và tính lại ở Nguồn lực.</span>
                </div>
              )}
            </>,
            workflowTarget,
          )}
      </div>
    </Card>
  )
}
