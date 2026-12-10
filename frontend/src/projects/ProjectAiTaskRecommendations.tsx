import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { apiFetch } from '../auth/session'
import { Badge, Button, Card, CardBody, CardHeader, DataTable, EmptyState, ErrorState, Field, Select, Skeleton } from '../components/ui'
import { useHrData } from '../hr-workspace/useHrData'
import { displayExactHours } from '../layout/exactHours'
import { formatCalendarDate } from '../layout/formatCalendarDate'
import type { SprintSummaryItem } from './SprintTasksWorkspace'
import type { SprintTaskItem } from './TaskDetailDrawer'
import { currentWeekStart } from './projectWeek'
import { ProjectWhatIfSimulation } from './ProjectWhatIfSimulation'
import {
  decodeTaskRecommendation, demoLabel, featureLabels, latestRecommendationRequest, snapshotExpiry, type Recommendation,
} from './aiTaskRecommendation'

type Skill = { id: string; name: string }
type State =
  | { status: 'idle' | 'loading' | 'stale' }
  | { status: 'error'; message: string }
  | { status: 'ready'; result: Recommendation }

const percent = new Intl.NumberFormat('vi-VN', { style: 'percent', maximumFractionDigits: 2 })
const hours = new Intl.NumberFormat('vi-VN', { maximumSignificantDigits: 17 })
const shortDate = new Intl.DateTimeFormat('vi-VN', {
  dateStyle: 'short', timeStyle: 'medium', timeZone: 'Asia/Ho_Chi_Minh',
})
const exclusionLabels: Record<string, string> = {
  SKILL_MISMATCH: 'Không khớp kỹ năng', DEV_INACTIVE: 'DEV không hoạt động',
  ALLOCATION_AMBIGUITY: 'Đã có phân bổ cùng dự án trong tuần', MISSING_DECLARATION: 'Chưa khai báo giờ',
  EXHAUSTED: 'Hết quỹ giờ', OVER_ALLOCATED: 'Đã vượt quỹ giờ', INSUFFICIENT_HOURS: 'Không đủ giờ trọn Task',
  INVALID_DECLARATION: 'Khai báo giờ không hợp lệ',
}

type WorkflowCallbacks = { onDecisionSaved: () => void; onShowHistory: () => void }

export function ProjectAiTaskRecommendations({ projectId, sprints, ...workflow }: {
  projectId: string
  sprints: SprintSummaryItem[]
} & WorkflowCallbacks) {
  const id = useId()
  const [sprintId, setSprintId] = useState('')
  const sprint = sprints.find(item => item.id === sprintId)
  return (
    <Card ariaLabelledBy={id}>
      <CardHeader titleId={id} title="AI đề xuất nhân sự theo Task"
        subtitle="Xem khả năng hoàn thành đúng hạn dự đoán trong phạm vi dữ liệu mô phỏng."
        actions={<Badge tone="neutral">{demoLabel}</Badge>} />
      <CardBody>
        {sprints.length === 0 ? <EmptyState title="Dự án chưa có Sprint" /> : (
          <Field label="Sprint" htmlFor={id + '-sprint'}>
            <Select id={id + '-sprint'} value={sprint?.id ?? ''} onChange={event => setSprintId(event.target.value)}>
              <option value="">Chọn Sprint</option>
              {sprints.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
            </Select>
          </Field>
        )}
        {sprint && <TaskRanking key={projectId + ':' + sprint.id} projectId={projectId} sprintId={sprint.id} {...workflow} />}
      </CardBody>
    </Card>
  )
}

function TaskRanking({ projectId, sprintId, onDecisionSaved, onShowHistory }: {
  projectId: string; sprintId: string
} & WorkflowCallbacks) {
  const id = useId()
  const tasks = useHrData<SprintTaskItem[]>(`/api/sprints/${sprintId}/tasks`)
  const skills = useHrData<Skill[]>('/api/skills')
  const [taskId, setTaskId] = useState('')
  const [skillId, setSkillId] = useState('')
  const [state, setState] = useState<State>({ status: 'idle' })
  const [selected, setSelected] = useState<string | null>(null)
  const [handoff, setHandoff] = useState<string | null>(null)
  const whatIf = useRef<HTMLDivElement>(null)
  const [request] = useState(latestRecommendationRequest)
  const [weekAtLoad, setWeekAtLoad] = useState(currentWeekStart)
  useEffect(() => () => request.cancel(), [request])
  useEffect(() => {
    if (handoff) whatIf.current?.focus()
  }, [handoff])
  const result = state.status === 'ready' ? state.result : null
  useEffect(() => {
    if (!result) return
    const timer = window.setTimeout(() => {
      setSelected(null)
      setHandoff(null)
      setState({ status: 'stale' })
    }, Math.max(0, snapshotExpiry(result) - Date.now()))
    return () => window.clearTimeout(timer)
  }, [result])

  function invalidate() {
    request.cancel()
    setSelected(null)
    setHandoff(null)
    setState({ status: 'idle' })
  }

  function refresh() {
    invalidate()
    setWeekAtLoad(currentWeekStart())
    tasks.retry()
  }

  if (tasks.state.status === 'loading' || skills.state.status === 'loading') {
    return <div role="status" aria-label="Đang tải Task và kỹ năng"><Skeleton height={64} /></div>
  }
  if (tasks.state.status === 'error') return <ErrorState message="Không tải được Task." onRetry={refresh} />
  if (skills.state.status === 'error') {
    return <ErrorState message="Không tải được kỹ năng." onRetry={skills.retry} />
  }
  const options = tasks.state.data.filter(task => task.status === 'TODO' && !task.assignee)
  if (!options.length) return <EmptyState title="Không có Task chưa giao ở trạng thái TODO" />
  if (!skills.state.data.length) return <EmptyState title="Chưa có kỹ năng để xác nhận" />
  const task = options.find(item => item.id === taskId)
  const missingTaskPlan = task && (!task.dueDate || task.estimatedHours == null || task.estimatedHours <= 0)
  const candidate = result?.candidates.find(item => item.employeeId === selected)
  const skillName = skills.state.data.find(skill => skill.id === skillId)?.name ?? ''

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!task || !skillId || missingTaskPlan) return
    const active = request.start()
    setSelected(null)
    setHandoff(null)
    setState({ status: 'loading' })
    const requestId = crypto.randomUUID()
    try {
      const response = await apiFetch(`/api/projects/${projectId}/ai-task-recommendations`, {
        method: 'POST', signal: active.signal, headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ taskId, skillId, requestId, expectedRevision: task.workflowRevision }),
      })
      if (!request.accepts(active)) return
      if (response.status === 409) {
        setState({ status: 'stale' })
        return
      }
      if (!response.ok) {
        const message = response.status === 422 ? 'Task phải đủ giờ, có hạn hợp lệ trong tuần hiện tại và chưa được giao.'
          : response.status === 503 ? 'Tính năng chưa khả dụng trên môi trường demo này.'
          : response.status === 429 ? 'Đang có yêu cầu xếp hạng. Hãy thử lại.'
          : 'Không tải được đề xuất Task. Hãy kiểm tra quyền truy cập và thử lại.'
        setState({ status: 'error', message })
        return
      }
      const data = decodeTaskRecommendation(await response.json(), {
        projectId, taskId, skillId, requestId, taskRevision: task.workflowRevision,
      })
      if (!request.accepts(active)) return
      if (!data) throw new Error('Invalid task recommendation response.')
      setWeekAtLoad(data.weekStart)
      setState({ status: 'ready', result: data })
    } catch {
      if (request.accepts(active)) setState({ status: 'error', message: 'Không đọc được kết quả đề xuất Task.' })
    }
  }

  return (
    <div className="ai-task-recommendation">
      <form className="resource-filter-box ai-task-recommendation__form" onSubmit={event => void submit(event)}>
        <Field label="Task chưa giao" htmlFor={id + '-task'}>
          <Select id={id + '-task'} value={task?.id ?? ''} onChange={event => {
            invalidate(); setTaskId(event.target.value)
          }}>
            <option value="">Chọn Task</option>
            {options.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}
          </Select>
        </Field>
        <Field label="Xác nhận kỹ năng cần thiết" htmlFor={id + '-skill'}>
          <Select id={id + '-skill'} value={skillId} onChange={event => {
            invalidate(); setSkillId(event.target.value)
          }}>
            <option value="">Chọn kỹ năng</option>
            {skills.state.data.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
          </Select>
        </Field>
        <div className="ai-task-recommendation__actions">
          <Button type="submit" variant="primary" disabled={!task || !skillId || Boolean(missingTaskPlan)}
            loading={state.status === 'loading'}>Xếp hạng ứng viên</Button>
          <Button onClick={refresh}>Tải lại Task</Button>
        </div>
      </form>
      {task && <p>Ước lượng: {task.estimatedHours == null ? 'chưa có' : hours.format(task.estimatedHours)} giờ · Hạn: {
        task.dueDate ? formatCalendarDate(task.dueDate) : 'chưa có'
      } · Tuần hiện tại: {formatCalendarDate(weekAtLoad)}</p>}
      {missingTaskPlan && <p role="status">Bổ sung hạn hoàn thành và giờ ước lượng cho Task trước khi xếp hạng.</p>}
      {state.status === 'loading' && <p role="status">Đang kiểm tra quỹ giờ và xếp hạng…</p>}
      {state.status === 'error' && <ErrorState message={state.message} onRetry={refresh} />}
      {state.status === 'stale' && <ErrorState message="Ngữ cảnh xếp hạng đã cũ. Tải lại Task để chạy lại." onRetry={refresh} />}
      {result && <RankingResult result={result} selected={selected} onHandoff={() => {
        if (!candidate?.selectionReceipt || !candidate.expiresAt) return
        if (Date.parse(candidate.expiresAt) <= Date.now()) {
          invalidate()
          setState({ status: 'stale' })
          return
        }
        setHandoff(candidate.employeeId)
      }} onSelect={employeeId => {
        setHandoff(null)
        if (snapshotExpiry(result) <= Date.now()) {
          invalidate()
          setState({ status: 'stale' })
        } else setSelected(employeeId)
      }} />}
      {result && candidate?.selectionReceipt && candidate.expiresAt && handoff === candidate.employeeId && (
        <div ref={whatIf} tabIndex={-1}>
          <ProjectWhatIfSimulation
            key={candidate.selectionReceipt}
            scenario={{
              projectId, employeeId: candidate.employeeId, skillId, weekStart: result.weekStart,
              requiredHours: Number(result.estimatedHoursExact),
              aiSelection: { receipt: candidate.selectionReceipt, remainingHoursExact: candidate.remainingHoursExact, expiresAt: candidate.expiresAt },
            }}
            suggestedHours={Number(result.estimatedHoursExact)} suggestedHoursExact={result.estimatedHoursExact}
            employeeName={candidate.displayName} skillName={skillName}
            fixedHours initiallyStale={false} includesApply onDecisionSaved={onDecisionSaved} onShowHistory={onShowHistory}
          />
        </div>
      )}
    </div>
  )
}

function RankingResult({ result, selected, onSelect, onHandoff }: {
  result: Recommendation; selected: string | null; onSelect: (employeeId: string) => void; onHandoff: () => void
}) {
  const excluded = Object.entries(result.exclusions).filter(([key, count]) => exclusionLabels[key] && count > 0)
  const ready = result.candidates.some(item => item.employeeId === selected && item.selectionReceipt)
  return (
    <section className="ai-task-recommendation" aria-label="Kết quả xếp hạng Task">
      <p role="status">
        {result.eligibleCount} ứng viên đủ điều kiện · {displayExactHours(result.estimatedHoursExact)} giờ cho trọn Task ·
        Dữ liệu lúc {shortDate.format(new Date(result.capturedAt))} (giờ Việt Nam)
      </p>
      {result.model && <p>
        <Badge tone="neutral">{demoLabel}</Badge>{' '}
        {result.model.modelVersion} · Dữ liệu huấn luyện: {result.model.datasetVersion} · Artifact {result.model.provenanceId.slice(0, 12)}
      </p>}
      {result.outcome === 'RULE_BASED_FALLBACK' && <p role="status">
        <Badge tone="neutral">RULE_BASED_FALLBACK</Badge>{' '}
        Mô hình không khả dụng cho lượt này. Danh sách được sắp theo quỹ giờ chưa phân bổ.
      </p>}
      {result.unscoredCount > 0 && <p role="status">{result.unscoredCount} ứng viên đủ điều kiện chưa được chấm.</p>}
      {result.outcome === 'NO_ELIGIBLE_CANDIDATE' && <EmptyState title="Không có ứng viên đủ giờ cho trọn Task" />}
      {result.outcome === 'CANDIDATE_LIMIT' && <ErrorState message="Có hơn 100 ứng viên đủ điều kiện. Chế độ AI chưa xếp hạng danh sách này." />}
      {excluded.length > 0 && <details>
        <summary>Lý do ứng viên không đủ điều kiện</summary>
        <ul>{excluded.map(([key, count]) => <li key={key}>{exclusionLabels[key]}: {count}</li>)}</ul>
      </details>}
      {result.candidates.length > 0 && <>
        <DataTable ariaLabel="Xếp hạng nhân sự theo Task" className="ai-task-recommendation__table">
          <thead><tr>
            <th scope="col">Ứng viên</th><th scope="col">Dự đoán đúng hạn</th><th scope="col">Quỹ giờ còn lại</th>
            <th scope="col">Tỷ lệ phân bổ / Task mở</th><th scope="col">Giải thích</th><th scope="col">Phương án</th>
          </tr></thead>
          <tbody>{result.candidates.map((candidate, index) => (
            <tr key={candidate.employeeId}>
              <th scope="row">{index + 1}. {candidate.displayName}</th>
              <td>{candidate.source === 'ML' ? percent.format(candidate.score) : '—'}</td>
              <td>{displayExactHours(candidate.remainingHoursExact)} giờ</td>
              <td>{percent.format(candidate.workloadRatio)} / {candidate.activeTaskCount ?? 'Chưa rõ'}</td>
              <td>{candidate.source === 'ML' ? (
                <details>
                  <summary>Yếu tố ảnh hưởng</summary>
                  <p>Mức nền: {percent.format(candidate.explanation.baseValue)}</p>
                  <ul>{candidate.explanation.factors.map(factor => (
                    <li key={factor.feature}>{featureLabels[factor.feature]}: {factor.contribution >= 0 ? '+' : ''}
                      {(factor.contribution * 100).toLocaleString('vi-VN', { maximumFractionDigits: 2 })} đ.pt</li>
                  ))}</ul>
                </details>
              ) : 'Khớp kỹ năng và đủ quỹ giờ cho trọn Task.'}</td>
              <td><Button size="sm" aria-pressed={selected === candidate.employeeId} onClick={() => onSelect(candidate.employeeId)}>
                {selected === candidate.employeeId ? 'Đã chọn' : 'Chọn xem xét'}
              </Button></td>
            </tr>
          ))}</tbody>
        </DataTable>
        <div className="ai-task-recommendation__actions">
          <Button disabled={!ready} onClick={onHandoff}>Chuyển sang What-if</Button>
          {selected && !ready && <span role="status">Ứng viên này chưa có bằng chứng cho What-if.</span>}
        </div>
      </>}
    </section>
  )
}
