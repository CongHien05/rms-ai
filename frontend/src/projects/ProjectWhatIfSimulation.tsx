import { useEffect, useId, useState, type FormEvent } from 'react'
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
  const steps = includesApply ? ['Phương án', 'Mô phỏng', 'Quyết định', 'Áp dụng'] : ['Phương án', 'Mô phỏng', 'Quyết định']
  return <ol className="workflow-steps" aria-label="Các bước What-if và quyết định">
    {steps.map((step, index) => <li key={step} aria-current={current === index + 1 ? 'step' : undefined} data-complete={current > index + 1}>
      <span>{index + 1}</span> {step}
    </li>)}
  </ol>
}

export function ProjectWhatIfSimulation({
  scenario, suggestedHours, suggestedHoursExact, employeeName, skillName, initiallyStale, onDecisionSaved, onShowHistory,
  fixedHours, onSimulationStarted, includesApply, showApply,
}: Props) {
  const heading = useId()
  const [run] = useState(() => new SimulationRun())
  const [input, setInput] = useState(suggestedHoursExact ? exactHoursInput(suggestedHoursExact) : String(suggestedHours))
  const [state, setState] = useState<SimulationState>({ status: initiallyStale ? 'stale' : 'idle' })
  const [decisionSaved, setDecisionSaved] = useState<DecisionChoice | null>(null)
  const [showForm, setShowForm] = useState(false)
  useEffect(() => () => run.invalidate(), [run])

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const supportHours = Number(input)
    const supportHoursExact = parseHoursInput(input)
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

  const impact = state.status === 'success' ? (
    <table className="table what-if-impact">
      <thead><tr><th scope="col">Chỉ số</th><th scope="col">Trước</th><th scope="col">Giả định</th><th scope="col">Thay đổi</th></tr></thead>
      <tbody>
        <tr><th scope="row">Giờ cần còn thiếu</th><td>{hours.format(scenario.requiredHours)} giờ</td>
          <td>{state.impactExact ? displayExactHours(state.impactExact.remainingRequiredHours) : hours.format(state.impact.remainingRequiredHours)} giờ</td>
          <td>{displayHoursDelta(scenario.requiredHours, state.impact.remainingRequiredHours, undefined, state.impactExact?.remainingRequiredHours)}</td></tr>
        <tr><th scope="row">Giờ trống giả định còn lại</th>
          <td>{state.availableHoursBeforeExact ? displayExactHours(state.availableHoursBeforeExact) : hours.format(state.availableHoursBefore)} giờ</td>
          <td>{state.impactExact ? displayExactHours(state.impactExact.remainingAvailableHours) : hours.format(state.impact.remainingAvailableHours)} giờ</td>
          <td>{displayHoursDelta(state.availableHoursBefore, state.impact.remainingAvailableHours, state.availableHoursBeforeExact, state.impactExact?.remainingAvailableHours)}</td></tr>
        <tr><th scope="row">Giờ hỗ trợ giả định</th><td>—</td>
          <td>{state.impactExact ? displayExactHours(state.impactExact.hypotheticalSupportHours) : hours.format(state.impact.hypotheticalSupportHours)} giờ</td><td>—</td></tr>
      </tbody>
    </table>
  ) : null

  return (
    <section className="what-if-workflow" aria-labelledby={heading}>
      <div className="section-heading">
        <h2 id={heading}>Mô phỏng What-if</h2>
        <span className="scope-note">Mô phỏng giả định</span>
      </div>
      {!showApply && <WhatIfSteps includesApply={includesApply && !decisionSaved}
        current={state.status === 'success' && state.evidence ? (decisionSaved ? 4 : 3) : 2} />}
      <WhatIfSimulationPanels scenario={<>
        <p><strong>{employeeName}</strong></p>
        <p className="muted">{skillName} · Tuần {formatCalendarDate(scenario.weekStart)} · Cần {hours.format(scenario.requiredHours)} giờ</p>
        {decisionSaved && !showForm && <button type="button" className="button button--quiet button--sm simulation-again"
          onClick={() => setShowForm(true)}>Mô phỏng lại</button>}
        <form onSubmit={submit} noValidate hidden={!!decisionSaved && !showForm}>
          <label>
            Số giờ hỗ trợ giả định
            <input type="number" required step="any" readOnly={fixedHours} value={input} onChange={(event) => {
              run.invalidate()
              setInput(event.target.value)
              setState({ status: 'stale' })
            }} />
          </label>
          <button type="submit" className="button button--primary" disabled={state.status === 'loading'}>
            {state.status === 'error' || state.status === 'missing' ? 'Thử lại mô phỏng' : 'Xác nhận và mô phỏng'}
          </button>
        </form>
      </>} impact={<>
        {state.status === 'idle' && <p className="empty-copy">Xác nhận số giờ để xem tác động giả định.</p>}
        {state.status === 'loading' && <p role="status">Đang tính tác động…</p>}
        {state.status === 'stale' && <p role="status">Phương án đã thay đổi. Xác nhận lại để xem kết quả mới.</p>}
        {(state.status === 'invalid' || state.status === 'missing' || state.status === 'error') &&
          <p className="field-error" role="alert">{state.message}</p>}
        {impact}
        {state.status === 'success' && (state.evidence
          ? <ProjectDecisionControls key={state.evidence.simulationId} projectId={scenario.projectId}
              evidence={state.evidence} onDecisionSaved={record => { setDecisionSaved(record.decision); onDecisionSaved(record) }}
              onShowHistory={onShowHistory} />
          : <p className="empty-copy" role="status">Chưa thể ghi quyết định cho lượt này. Bạn có thể mô phỏng lại.</p>)}
        {decisionSaved === 'ACCEPT' && !showApply && <button type="button" className="button button--secondary button--sm"
          onClick={onShowHistory}>Mở lịch sử quyết định</button>}
      </>} />
    </section>
  )
}
