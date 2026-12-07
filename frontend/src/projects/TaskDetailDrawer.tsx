import { useState, type FormEvent } from 'react'
import {
  Avatar,
  Button,
  DatePicker,
  Drawer,
  Field,
  Input,
  Select,
  StatusBadge,
} from '../components/ui'
import { TaskAssignmentForm, type TaskAssignee } from './TaskAssignmentForm'
import { buildTaskPlanningPayload, type TaskPlanningPayload } from './taskPlanning'
import type { TaskStatus } from './taskProgress'

export type SprintTaskItem = {
  id: string
  sprintId: string
  title: string
  status: TaskStatus
  dueDate: string | null
  estimatedHours: number | null
  workflowRevision: number
  assignee: TaskAssignee | null
}

const statusOptions: { value: TaskStatus; label: string; tone: 'neutral' | 'info' | 'warning' | 'success' }[] = [
  { value: 'TODO', label: 'Chưa làm', tone: 'neutral' },
  { value: 'IN_PROGRESS', label: 'Đang làm', tone: 'info' },
  { value: 'BLOCKED', label: 'Bị chặn', tone: 'warning' },
  { value: 'DONE', label: 'Hoàn thành', tone: 'success' },
]

export function TaskDetailDrawer({
  task,
  sprintId,
  updating,
  error,
  onClose,
  onPatchTask,
  onRefresh,
}: {
  task: SprintTaskItem | null
  sprintId: string
  updating: boolean
  error?: string
  onClose: () => void
  onPatchTask: (
    taskId: string,
    payload: Partial<Pick<SprintTaskItem, 'status' | 'dueDate' | 'estimatedHours'>>,
    fallbackError: string,
  ) => Promise<SprintTaskItem | null>
  onRefresh: (notice?: string) => Promise<void>
}) {
  const [dueDate, setDueDate] = useState(task?.dueDate ?? '')
  const [estimatedHours, setEstimatedHours] = useState(task?.estimatedHours?.toString() ?? '')
  const [localError, setLocalError] = useState('')

  if (!task) return null
  const currentStatus = statusOptions.find(item => item.value === task.status) ?? statusOptions[0]

  async function savePlanning(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!task) return
    setLocalError('')
    let planning: TaskPlanningPayload
    try {
      planning = buildTaskPlanningPayload(dueDate, estimatedHours)
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Thông tin công việc không hợp lệ.')
      return
    }
    const changed = {
      ...(planning.dueDate !== task.dueDate ? { dueDate: planning.dueDate } : {}),
      ...(planning.estimatedHours !== task.estimatedHours
        ? { estimatedHours: planning.estimatedHours }
        : {}),
    }
    const updated = await onPatchTask(
      task.id,
      changed,
      'Cập nhật hạn và số giờ ước tính thất bại. Đã giữ dữ liệu cũ.',
    )
    if (updated) onClose()
  }

  return (
    <Drawer
      open={!!task}
      title={task.title}
      subtitle={`Phiên bản quy trình #${task.workflowRevision}`}
      onClose={onClose}
    >
      <div className="task-drawer-section">
        <div className="action-group" style={{ justifyContent: 'space-between' }}>
          <StatusBadge tone={currentStatus.tone} label={currentStatus.label} />
          {task.assignee && (
            <div className="action-group">
              <Avatar name={task.assignee.displayName} size="sm" />
              <span style={{ fontWeight: 600 }}>{task.assignee.displayName}</span>
            </div>
          )}
        </div>
      </div>

      <div className="task-drawer-section">
        <h3>Trạng thái công việc</h3>
        <Field label="Chuyển trạng thái" htmlFor="drawer-task-status">
          <Select
            id="drawer-task-status"
            value={task.status}
            disabled={updating}
            onChange={event =>
              void onPatchTask(
                task.id,
                { status: event.target.value as TaskStatus },
                'Cập nhật trạng thái thất bại. Đã giữ trạng thái cũ.',
              )
            }
          >
            {statusOptions.map(opt => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </Select>
        </Field>
      </div>

      <form className="task-drawer-section" onSubmit={savePlanning} noValidate>
        <h3>Kế hoạch &amp; thời lượng</h3>
        <div className="task-drawer-fields">
          <Field label="Hạn hoàn thành" htmlFor="drawer-due-date">
            <DatePicker
              id="drawer-due-date"
              value={dueDate}
              onChange={event => setDueDate(event.target.value)}
              disabled={updating}
            />
          </Field>
          <Field label="Giờ ước tính" htmlFor="drawer-est-hours" hint="Để trống để xóa giá trị ước tính">
            <Input
              id="drawer-est-hours"
              type="number"
              min="0"
              step="any"
              placeholder="Ví dụ: 3.5"
              value={estimatedHours}
              onChange={event => setEstimatedHours(event.target.value)}
              disabled={updating}
            />
          </Field>
        </div>
        {(localError || error) && (
          <p role="alert" className="field-error">
            {localError || error}
          </p>
        )}
        <div className="action-group">
          <Button variant="primary" size="sm" type="submit" loading={updating}>
            Lưu kế hoạch
          </Button>
          <Button variant="secondary" size="sm" onClick={onClose} disabled={updating}>
            Đóng
          </Button>
        </div>
      </form>

      <div className="task-drawer-section">
        <h3>Phân công nhân sự</h3>
        {task.status === 'DONE' ? (
          <p className="muted">Công việc đã hoàn thành; không thay đổi phân công khi ở trạng thái DONE.</p>
        ) : (
          <TaskAssignmentForm
            key={task.id}
            path={`/api/sprints/${sprintId}/tasks/${task.id}`}
            title={task.title}
            assignee={task.assignee}
            revision={task.workflowRevision}
            onRefresh={onRefresh}
            onClose={onClose}
          />
        )}
      </div>
    </Drawer>
  )
}
