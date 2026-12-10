import { useEffect, useId, useState, type FormEvent } from 'react'
import { Avatar, Badge, Button, Card, CardBody, CardHeader, DataTable, Field, Input } from '../components/ui'
import { formatCalendarDate } from '../layout/formatCalendarDate'
import { WhatIfSimulationPanels } from '../resource-recommendation/WhatIfSimulationPanels'
import { SimulationRun, type SimulationInput, type SimulationState } from './simulationRun'
import { ProjectDecisionControls } from './ProjectDecisionControls'
import type { DecisionChoice, DecisionRecord } from './decisionRequest'
import { displayExactHours, displayHoursDelta, exactHoursInput, parseHoursInput } from '../layout/exactHours'

type Props = {
  scenario: Omit<SimulationInput, 'supportHours' | 'supportHoursExact'>
  suggestedHours: number
  suggestedHoursExact?: string
  employeeName: string
  skillName: string
  initiallyStale: boolean
  onDecisionSaved: (record: DecisionRecord) => void
  onShowHistory: () => void
  fixedHours?: boolean
  onSimulationStarted?: () => void
  includesApply?: boolean
  showApply?: boolean
}

const hours = new Intl.NumberFormat('vi-VN', { maximumSignificantDigits: 17 })

export function WhatIfSteps({ current, includesApply }: { current: 2 | 3 | 4 | 5; includesApply?: boolean }) {
  const steps = includesApply
    ? ['Chọn phương án', 'Chạy mô phỏng', 'Quyết định (ACCEPT/REJECT)', 'Áp dụng phân bổ']
    : ['Chọn phương án', 'Chạy mô phỏng', 'Quyết định (ACCEPT/REJECT)']
  return (
    <ol className="workflow-steps" aria-label="Các bước What-if và quyết định">
      {steps.map((step, index) => (
        <li
          key={step}
          aria-current={current === index + 1 ? 'step' : undefined}
          data-complete={current > index + 1}
        >
          <span>{index + 1}</span>
          {step}
        </li>
      ))}
    </ol>
  )
}

export function ProjectWhatIfSimulation({
  scenario,
  suggestedHours,
  suggestedHoursExact,
  employeeName,
  skillName,
  initiallyStale,
  onDecisionSaved,
  onShowHistory,
  fixedHours,
  onSimulationStarted,
  includesApply,
  showApply,
}: Props) {
  const heading = useId()
  const [run] = useState(() => new SimulationRun())
  const [input, setInput] = useState(
    suggestedHoursExact ? exactHoursInput(suggestedHoursExact) : String(suggestedHours),
  )
  const [state, setState] = useState<SimulationState>({ status: initiallyStale ? 'stale' : 'idle' })
  const [decisionSaved, setDecisionSaved] = useState<DecisionChoice | null>(null)
  const [showForm, setShowForm] = useState(false)
  useEffect(() => () => run.invalidate(), [run])

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const supportHours = Number(input)
    const supportHoursExact = fixedHours && suggestedHoursExact ? suggestedHoursExact : parseHoursInput(input)
    if (!Number.isFinite(supportHours) || !supportHoursExact) {
      run.invalidate()
      setState({ status: 'invalid', message: 'Số giờ hỗ trợ phải là số hữu hạn lớn hơn 0.' })
      return
    }
    onSimulationStarted?.()
    setDecisionSaved(null)
    setShowForm(false)
    void run.execute({ ...scenario, supportHours, supportHoursExact }, setState)
  }

  const impact =
    state.status === 'success' ? (
      <DataTable className="what-if-impact">
        <thead>
          <tr>
            <th scope="col">Chỉ số</th>
            <th scope="col">Hiện tại</th>
            <th scope="col">Giả định</th>
            <th scope="col">Thay đổi</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">Giờ cần còn thiếu</th>
            <td className="tabular-nums">{hours.format(scenario.requiredHours)} giờ</td>
            <td className="tabular-nums">
              <strong>
                {state.impactExact
                  ? displayExactHours(state.impactExact.remainingRequiredHours)
                  : hours.format(state.impact.remainingRequiredHours)}{' '}
                giờ
              </strong>
            </td>
            <td className="tabular-nums">
              <strong style={{ color: 'var(--color-success-text)' }}>
                {displayHoursDelta(
                  scenario.requiredHours,
                  state.impact.remainingRequiredHours,
                  undefined,
                  state.impactExact?.remainingRequiredHours,
                )}
              </strong>
            </td>
          </tr>
          <tr>
            <th scope="row">Giờ trống giả định còn lại</th>
            <td className="tabular-nums">
              {state.availableHoursBeforeExact
                ? displayExactHours(state.availableHoursBeforeExact)
                : hours.format(state.availableHoursBefore)}{' '}
              giờ
            </td>
            <td className="tabular-nums">
              <strong>
                {state.impactExact
                  ? displayExactHours(state.impactExact.remainingAvailableHours)
                  : hours.format(state.impact.remainingAvailableHours)}{' '}
                giờ
              </strong>
            </td>
            <td className="tabular-nums">
              <strong style={{ color: 'var(--color-info-text)' }}>
                {displayHoursDelta(
                  state.availableHoursBefore,
                  state.impact.remainingAvailableHours,
                  state.availableHoursBeforeExact,
                  state.impactExact?.remainingAvailableHours,
                )}
              </strong>
            </td>
          </tr>
          <tr>
            <th scope="row">Giờ hỗ trợ giả định</th>
            <td>—</td>
            <td className="tabular-nums">
              <strong>
                {state.impactExact
                  ? displayExactHours(state.impactExact.hypotheticalSupportHours)
                  : hours.format(state.impact.hypotheticalSupportHours)}{' '}
                giờ
              </strong>
            </td>
            <td>—</td>
          </tr>
        </tbody>
      </DataTable>
    ) : null

  return (
    <Card ariaLabelledBy={heading}>
      <CardHeader
        titleId={heading}
        title="Mô phỏng What-if"
        subtitle="Kết quả chỉ là tính toán giả định — không làm thay đổi quỹ giờ hay phân bổ thật."
        actions={<Badge tone="info">Mô phỏng giả định</Badge>}
      />
      <CardBody>
        <div className="what-if-workflow">
          {!showApply && (
            <WhatIfSteps
              includesApply={includesApply && !decisionSaved}
              current={state.status === 'success' && state.evidence ? (decisionSaved ? 4 : 3) : 2}
            />
          )}

          <WhatIfSimulationPanels
            scenario={
              <div style={{ display: 'grid', gap: 14 }}>
                <div className="action-group">
                  <Avatar name={employeeName} size="md" />
                  <div>
                    <strong style={{ display: 'block', color: 'var(--color-text-primary)' }}>
                      {employeeName}
                    </strong>
                    <span className="muted">
                      {skillName} · Tuần {formatCalendarDate(scenario.weekStart)} · Cần{' '}
                      {hours.format(scenario.requiredHours)} giờ
                    </span>
                  </div>
                </div>

                {decisionSaved && !showForm && (
                  <div>
                    <Button variant="secondary" size="sm" onClick={() => setShowForm(true)}>
                      {fixedHours ? 'Mô phỏng lại' : 'Mô phỏng lại với số giờ khác'}
                    </Button>
                  </div>
                )}

                <form onSubmit={submit} noValidate hidden={!!decisionSaved && !showForm} style={{ display: 'grid', gap: 12 }}>
                  <Field
                    label="Số giờ hỗ trợ giả định"
                    htmlFor="whatif-support-hours"
                    hint={scenario.aiSelection ? 'Giờ hỗ trợ cho trọn Task theo đề xuất đã xác thực.'
                      : fixedHours ? 'Giá trị cố định theo phương án tối ưu đã chọn.' : undefined}
                  >
                    <Input
                      id="whatif-support-hours"
                      type="number"
                      required
                      step="any"
                      readOnly={fixedHours}
                      value={input}
                      onChange={event => {
                        run.invalidate()
                        setInput(event.target.value)
                        setState({ status: 'stale' })
                      }}
                    />
                  </Field>
                  <div>
                    <Button type="submit" variant="primary" iconLeft="play" loading={state.status === 'loading'}>
                      {state.status === 'error' || state.status === 'missing'
                        ? 'Thử lại mô phỏng'
                        : 'Xác nhận và mô phỏng'}
                    </Button>
                  </div>
                </form>
              </div>
            }
            impact={
              <div style={{ display: 'grid', gap: 14 }}>
                {state.status === 'idle' && (
                  <p className="muted">Xác nhận số giờ ở cột bên trái để chạy mô phỏng giả định.</p>
                )}
                {state.status === 'loading' && (
                  <p className="muted" role="status">
                    Đang tính tác động giả định…
                  </p>
                )}
                {state.status === 'stale' && (
                  <div className="ui-alert ui-alert--warning" role="status">
                    <span>Phương án đã thay đổi. Xác nhận lại để xem kết quả mới.</span>
                  </div>
                )}
                {(state.status === 'invalid' || state.status === 'missing' || state.status === 'error') && (
                  <p className="field-error" role="alert">
                    {state.message}
                  </p>
                )}
                {impact}
                {state.status === 'success' &&
                  (state.evidence ? (
                    <ProjectDecisionControls
                      key={state.evidence.simulationId}
                      projectId={scenario.projectId}
                      evidence={state.evidence}
                      onDecisionSaved={record => {
                        setDecisionSaved(record.decision)
                        onDecisionSaved(record)
                      }}
                      onShowHistory={onShowHistory}
                    />
                  ) : (
                    <p className="muted" role="status">
                      Chưa thể ghi quyết định cho lượt này. Bạn có thể mô phỏng lại.
                    </p>
                  ))}
                {decisionSaved === 'ACCEPT' && !showApply && (
                  <div>
                    <Button variant="secondary" size="sm" iconRight="arrow" onClick={onShowHistory}>
                      Mở lịch sử quyết định để áp dụng
                    </Button>
                  </div>
                )}
              </div>
            }
          />
        </div>
      </CardBody>
    </Card>
  )
}
