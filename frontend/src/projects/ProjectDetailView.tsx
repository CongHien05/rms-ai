import { apiFetch } from '../auth/session.ts'
import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import './project-detail.css'
import { formatCalendarDate } from '../layout/formatCalendarDate'
import { Icon } from '../layout/Icon'
import { PageHeading } from '../layout/PageHeading'
import { projectTabs, keyboardProjectTab, type ProjectTab } from './projectNavigation'
import { Pagination } from '../layout/Pagination'
import { TaskLoadGuard } from './taskLoadGuard'
import { ProjectResourceRecommendations } from './ProjectResourceRecommendations'
import { ProjectResourceOptimization } from './ProjectResourceOptimization'
import { currentWeekStart } from './projectWeek'
import type { Allocation } from './allocationRequest'
import { ProjectDecisionHistory } from './ProjectDecisionHistory'
import { ProjectAllocationHistory } from './ProjectAllocationHistory'
import { ProjectRiskAssessment } from './ProjectRiskAssessment'
import { TaskAssignmentForm, type TaskAssignee } from './TaskAssignmentForm'
import {
  applyConfirmedTaskUpdate,
  buildTaskPlanningPayload,
  type TaskPlanningPayload,
} from './taskPlanning'
import {
  summarizeTaskProgress,
  type TaskProgress,
  type TaskStatus,
} from './taskProgress'

type Sprint = { id: string; projectId: string; name: string }

const TASK_STATUS_OPTIONS: { value: TaskStatus; label: string }[] = [
  { value: 'TODO', label: 'Chưa làm' },
  { value: 'IN_PROGRESS', label: 'Đang làm' },
  { value: 'BLOCKED', label: 'Bị chặn' },
  { value: 'DONE', label: 'Hoàn thành' },
]

type Task = {
  id: string
  sprintId: string
  title: string
  status: TaskStatus
  dueDate: string | null
  estimatedHours: number | null
  workflowRevision: number
  assignee: TaskAssignee | null
}

const PAGE_SIZE = 10
const taskHoursFormat = new Intl.NumberFormat('vi-VN', { maximumSignificantDigits: 15 })

// ── Cột phải: Công việc của đúng một Sprint đang chọn ─────────────────────────

interface SprintWorkspaceProps {
  readonly sprint: Sprint
  readonly overviewProgressTarget: HTMLDivElement | null
  readonly selector: ReactNode
  readonly onOpenRisk: () => void
  readonly onTaskDataChanged: () => void
}

function SelectedSprintWorkspace({ sprint, overviewProgressTarget, selector, onOpenRisk, onTaskDataChanged }: SprintWorkspaceProps) {
  const [tasks, setTasks] = useState<Task[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [title, setTitle] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [estimatedHours, setEstimatedHours] = useState('')
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const [showCreateTask, setShowCreateTask] = useState(false)
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null)
  const [editDueDate, setEditDueDate] = useState('')
  const [editEstimatedHours, setEditEstimatedHours] = useState('')
  const initialPlanning = useRef<TaskPlanningPayload | null>(null)
  const [updatingTaskIds, setUpdatingTaskIds] = useState<Record<string, boolean>>({})
  const [taskErrors, setTaskErrors] = useState<Record<string, string>>({})
  const [currentPage, setCurrentPage] = useState(1)
  const [assignmentTaskId, setAssignmentTaskId] = useState<string | null>(null)
  const [taskNotice, setTaskNotice] = useState('')

  const submitting = useRef(false)
  const updatingTasksRef = useRef<Set<string>>(new Set())
  const loadGuardRef = useRef(new TaskLoadGuard())
  const request = useRef<AbortController | null>(null)

  const isAnyTaskUpdating = Object.keys(updatingTaskIds).length > 0
  const progress: TaskProgress = summarizeTaskProgress(tasks)

  const load = useCallback(async (keepDraft = false) => {
    const loadRevision = loadGuardRef.current.beginLoad()
    if (loadRevision === null) return

    request.current?.abort()
    const ctrl = new AbortController()
    request.current = ctrl
    setLoading(true)
    setLoadError('')
    try {
      const res = await apiFetch(`/api/sprints/${sprint.id}/tasks`, { signal: ctrl.signal })
      if (!res.ok) throw new Error('load')
      const data: Task[] = await res.json()
      if (
        !ctrl.signal.aborted
        && loadGuardRef.current.canApplyLoad(loadRevision)
      ) {
        setTasks(data.map(item => ({
          ...item,
          status: item.status || 'TODO',
          dueDate: item.dueDate ?? null,
          estimatedHours: item.estimatedHours ?? null,
        })))
        if (!keepDraft) {
          setEditingTaskId(null)
          setCurrentPage(1)
        }
      }
    } catch {
      if (!ctrl.signal.aborted) setLoadError('Không tải được danh sách công việc.')
    } finally {
      if (request.current === ctrl) {
        request.current = null
        setLoading(false)
      }
    }
  }, [sprint.id])

  useEffect(() => {
    // eslint-disable-next-line react/set-state-in-effect
    void load()
    return () => request.current?.abort()
  }, [load])

  async function refreshTasks(notice = '') {
    onTaskDataChanged()
    setTaskNotice(notice)
    await load(true)
  }

  async function create(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (submitting.current || loading || updatingTasksRef.current.size > 0) return
    if (!title.trim()) { setFormError('Tên công việc không được để trống.'); return }
    let planning: TaskPlanningPayload
    try {
      planning = buildTaskPlanningPayload(dueDate, estimatedHours)
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Thông tin công việc không hợp lệ.')
      return
    }
    submitting.current = true
    setSaving(true)
    setFormError('')
    try {
      const res = await apiFetch(`/api/sprints/${sprint.id}/tasks`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: title.trim(), ...planning }),
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        const msg: string = Array.isArray(err?.message)
          ? (err.message as string[]).join('; ')
          : (typeof err?.message === 'string' ? err.message : 'Tạo công việc thất bại.')
        setFormError(msg)
        return
      }
      const created: Task = await res.json()
      setTasks(prev => [...prev, {
        ...created,
        status: created.status || 'TODO',
        dueDate: created.dueDate ?? null,
        estimatedHours: created.estimatedHours ?? null,
      }])
      setTitle('')
      setDueDate('')
      setEstimatedHours('')
      setShowCreateTask(false)
      onTaskDataChanged()
    } catch {
      setFormError('Chưa xác nhận kết quả. Tải lại trước khi thử lại.')
    } finally {
      submitting.current = false
      setSaving(false)
    }
  }

  async function patchTask(
    taskId: string,
    payload: Partial<Pick<Task, 'status' | 'dueDate' | 'estimatedHours'>>,
    fallbackError: string,
  ): Promise<Task | null> {
    const task = tasks.find(item => item.id === taskId)
    if (!task || submitting.current || updatingTasksRef.current.has(taskId)) return null
    loadGuardRef.current.beginUpdate()
    request.current?.abort()
    request.current = null
    setLoading(false)

    updatingTasksRef.current.add(taskId)
    setUpdatingTaskIds(prev => ({ ...prev, [taskId]: true }))
    setTaskErrors(prev => {
      const next = { ...prev }
      delete next[taskId]
      return next
    })

    let refresh = false
    try {
      const res = await apiFetch(`/api/sprints/${sprint.id}/tasks/${taskId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...payload, expectedRevision: task.workflowRevision }),
      })
      if (!res.ok) {
        refresh = res.status === 409 || res.status === 503
        const err = await res.json().catch(() => ({}))
        const msg = Array.isArray(err?.message)
          ? err.message.join('; ')
          : (typeof err?.message === 'string' ? err.message : fallbackError)
        throw new Error(msg)
      }
      const updated: Task = await res.json()
      setTasks(prev => applyConfirmedTaskUpdate(prev, {
        ...updated,
        status: updated.status || 'TODO',
        dueDate: updated.dueDate ?? null,
        estimatedHours: updated.estimatedHours ?? null,
      }))
      onTaskDataChanged()
      return updated
    } catch (err: unknown) {
      if (!(err instanceof Error) || err instanceof TypeError) refresh = true
      const message = err instanceof Error ? err.message : fallbackError
      setTaskErrors(prev => ({ ...prev, [taskId]: message }))
      return null
    } finally {
      loadGuardRef.current.finishUpdate()
      updatingTasksRef.current.delete(taskId)
      setUpdatingTaskIds(prev => {
        const next = { ...prev }
        delete next[taskId]
        return next
      })
      if (refresh) void refreshTasks()
    }
  }

  function handleStatusChange(taskId: string, newStatus: TaskStatus) {
    void patchTask(taskId, { status: newStatus }, 'Cập nhật trạng thái thất bại. Đã giữ trạng thái cũ.')
  }

  function beginPlanningEdit(task: Task) {
    if (saving || updatingTasksRef.current.size > 0) return
    setEditingTaskId(task.id)
    setEditDueDate(task.dueDate ?? '')
    setEditEstimatedHours(task.estimatedHours?.toString() ?? '')
    initialPlanning.current = { dueDate: task.dueDate, estimatedHours: task.estimatedHours }
    setTaskErrors(prev => {
      const next = { ...prev }
      delete next[task.id]
      return next
    })
  }

  async function updatePlanning(e: FormEvent<HTMLFormElement>, taskId: string) {
    e.preventDefault()
    let planning: TaskPlanningPayload
    try {
      planning = buildTaskPlanningPayload(editDueDate, editEstimatedHours)
    } catch (error) {
      setTaskErrors(prev => ({
        ...prev,
        [taskId]: error instanceof Error ? error.message : 'Thông tin công việc không hợp lệ.',
      }))
      return
    }

    const initial = initialPlanning.current
    const changed = {
      ...(planning.dueDate !== initial?.dueDate ? { dueDate: planning.dueDate } : {}),
      ...(planning.estimatedHours !== initial?.estimatedHours ? { estimatedHours: planning.estimatedHours } : {}),
    }
    const updated = await patchTask(
      taskId,
      changed,
      'Cập nhật hạn và số giờ ước tính thất bại. Đã giữ dữ liệu cũ.',
    )
    if (updated) setEditingTaskId(current => current === taskId ? null : current)
  }

  // Phân trang 10 dòng
  const totalPages = Math.max(1, Math.ceil(tasks.length / PAGE_SIZE))
  const displayedTasks = tasks.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)
  const assignmentTask = tasks.find(task => task.id === assignmentTaskId)

  const progressMessage = loading ? 'Đang tải công việc…' : loadError ? 'Chưa tải được tiến độ công việc'
    : progress.total ? `${progress.completed}/${progress.total} công việc hoàn thành` : 'Sprint này chưa có công việc.'
  const ready = !loading && !loadError
  const sprintSummary = (
    <>
      {ready && <dl className="sprint-metrics" aria-label="Chỉ số Sprint đang chọn">
        <div><dt>Tổng công việc</dt><dd>{progress.total}</dd></div>
        <div data-tone="success"><dt>Hoàn thành</dt><dd>{progress.completed}</dd></div>
        <div data-tone="warning"><dt>Bị chặn</dt><dd>{progress.blocked}</dd></div>
        <div data-tone="primary"><dt>Tiến độ Sprint</dt><dd>{progress.completionRate}%</dd></div>
      </dl>}
      <section className="panel sprint-progress-panel" aria-label="Tiến độ Sprint">
        <div className="sprint-progress-panel__header">
          <div><h2>{sprint.name}</h2><p>{progressMessage}</p></div>
          {selector}
        </div>
        {ready && !!progress.total && <progress className="sprint-progress-bar" max={100} value={progress.completionRate}
          aria-label={`Tiến độ hoàn thành ${sprint.name}`} />}
      </section>
    </>
  )

  return (
    <div className="sprint-workspace" data-sprint-id={sprint.id}>
      {overviewProgressTarget && createPortal(
        ready ? <>
          <dl className="overview-metrics">
            <div><dt>Công việc</dt><dd>{progress.total}</dd></div>
            <div><dt>Hoàn thành</dt><dd>{progress.completed}</dd></div>
            <div><dt>Bị chặn</dt><dd>{progress.blocked}</dd></div>
            <div><dt>Tiến độ Sprint</dt><dd>{progress.completionRate}%</dd></div>
          </dl>
          {!!progress.total && <progress className="sprint-progress-bar" max={100} value={progress.completionRate}
            aria-label={`Tiến độ hoàn thành ${sprint.name}`} />}
          <p className="muted">{progressMessage}</p>
        </> : <p className="muted" role="status">{progressMessage}</p>,
        overviewProgressTarget,
      )}
      {sprintSummary}
      <section className="sprint-workspace-card" aria-labelledby="sprint-task-title">
        <div className="sprint-workspace-header">
          <h2 id="sprint-task-title" className="sprint-workspace-title">Danh sách công việc</h2>
          <div className="sprint-workspace-header__actions">
            <button
              type="button"
              className="button button--secondary button--sm"
              onClick={() => void refreshTasks()}
              disabled={loading || saving || isAnyTaskUpdating}
              title="Tải lại danh sách công việc"
            >
              <Icon name="reload" size={16} /> Làm mới tiến độ
            </button>
            <button
              type="button"
              className="button button--primary button--sm"
              aria-expanded={showCreateTask}
              onClick={() => setShowCreateTask(show => !show)}
              disabled={saving || loading || isAnyTaskUpdating}
            >
              {!showCreateTask && <Icon name="plus" size={16} />} {showCreateTask ? 'Đóng biểu mẫu' : 'Tạo công việc'}
            </button>
          </div>
        </div>

        {/* Form thêm Task chỉ mở khi bấm */}
        {showCreateTask && (
          <form className="task-inline-create" onSubmit={create} noValidate>
            <div className="task-form-row">
              <div className="task-form-field task-form-field--title">
                <label htmlFor={`task-title-${sprint.id}`}>Tên công việc</label>
                <input
                  id={`task-title-${sprint.id}`}
                  placeholder="Nhập tên công việc…"
                  value={title}
                  onChange={e => setTitle(e.target.value)}
                  disabled={saving || isAnyTaskUpdating}
                  aria-invalid={!!formError}
                  aria-describedby={formError ? `task-err-${sprint.id}` : undefined}
                  autoFocus
                />
              </div>
              <div className="task-form-field">
                <label htmlFor={`task-due-date-${sprint.id}`}>Hạn hoàn thành</label>
                <input
                  id={`task-due-date-${sprint.id}`}
                  type="date"
                  value={dueDate}
                  onChange={e => setDueDate(e.target.value)}
                  disabled={saving || isAnyTaskUpdating}
                />
              </div>
              <div className="task-form-field">
                <label htmlFor={`task-estimated-hours-${sprint.id}`}>Giờ ước tính</label>
                <input
                  id={`task-estimated-hours-${sprint.id}`}
                  type="number"
                  min="0"
                  step="any"
                  placeholder="Ví dụ: 3.5"
                  value={estimatedHours}
                  onChange={e => setEstimatedHours(e.target.value)}
                  disabled={saving || isAnyTaskUpdating}
                />
              </div>
            </div>
            <div className="task-create-actions">
              <button
                className="button button--primary button--sm"
                disabled={saving || loading || isAnyTaskUpdating}
                type="submit"
              >
                {saving ? 'Đang tạo…' : 'Tạo công việc'}
              </button>
              <button
                className="button button--secondary button--sm"
                type="button"
                onClick={() => {
                  setShowCreateTask(false)
                  setFormError('')
                }}
                disabled={saving}
              >
                Hủy
              </button>
            </div>
            {formError && (
              <p id={`task-err-${sprint.id}`} role="alert" className="field-error">
                {formError}
              </p>
            )}
          </form>
        )}

        {/* Thông báo tải / lỗi */}
        {loading && (
          <p role="status" className="status-text task-status-notice">
            Đang tải công việc…
          </p>
        )}

        {!loading && loadError && (
          <div role="alert" className="task-error-box">
            <p className="field-error">{loadError}</p>
            <button className="button button--secondary button--sm" type="button" onClick={() => void load()}>
              Thử lại
            </button>
          </div>
        )}

        {!loading && !loadError && tasks.length === 0 && (
          <div className="task-empty-box">
            <p className="empty-hint">Sprint này chưa có công việc.</p>
          </div>
        )}

        {taskNotice && <p className="task-status-notice" role="status">{taskNotice}</p>}
        {assignmentTask && assignmentTask.status !== 'DONE' && <TaskAssignmentForm key={assignmentTask.id}
          path={`/api/sprints/${sprint.id}/tasks/${assignmentTask.id}`} title={assignmentTask.title}
          assignee={assignmentTask.assignee} revision={assignmentTask.workflowRevision}
          onRefresh={refreshTasks} onClose={() => setAssignmentTaskId(null)} />}
        {!loading && !loadError && tasks.length > 0 && (
          <div className="task-table-wrapper">
            {/* Desktop Table View */}
            <table className="table task-table" aria-label={`Danh sách công việc của ${sprint.name}`}>
              <thead>
                <tr role="row">
                  <th scope="col" className="task-th task-th--title">Tên công việc</th>
                  <th scope="col" className="task-th task-th--status">Trạng thái</th>
                  <th scope="col" className="task-th task-th--date">Hạn hoàn thành</th>
                  <th scope="col" className="task-th task-th--hours">Ước tính</th>
                  <th scope="col">Người phụ trách</th>
                  <th scope="col" className="task-th task-th--actions">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {displayedTasks.map(task => {
                  const isUpdating = !!updatingTaskIds[task.id]
                  const error = taskErrors[task.id]
                  const isBlocked = task.status === 'BLOCKED'
                  const isEditing = editingTaskId === task.id

                  return (
                    <tr
                      key={task.id}
                      role="row"
                      data-task-id={task.id}
                      data-status={task.status}
                      className={`task-tr ${isBlocked ? 'task-tr--blocked' : ''}`}
                    >
                      {/* Cột 1: Tên Task (ưu tiên chiều rộng) */}
                      <td className="task-td task-td--title">
                        <span className="task-name">{task.title}</span>
                        {isEditing && (
                          <form
                            className="task-edit-subform"
                            onSubmit={e => void updatePlanning(e, task.id)}
                            noValidate
                          >
                            <div className="task-edit-fields">
                              <div className="task-form-field">
                                <label htmlFor={`edit-due-${task.id}`}>Hạn hoàn thành</label>
                                <input
                                  id={`edit-due-${task.id}`}
                                  type="date"
                                  value={editDueDate}
                                  onChange={e => setEditDueDate(e.target.value)}
                                  disabled={isUpdating}
                                />
                              </div>
                              <div className="task-form-field">
                                <label htmlFor={`edit-hours-${task.id}`}>Số giờ ước tính</label>
                                <input
                                  id={`edit-hours-${task.id}`}
                                  type="number"
                                  min="0"
                                  step="any"
                                  placeholder="Để trống để xóa"
                                  value={editEstimatedHours}
                                  onChange={e => setEditEstimatedHours(e.target.value)}
                                  disabled={isUpdating}
                                />
                              </div>
                              <div className="task-edit-btns">
                                <button
                                  className="button button--primary button--sm"
                                  type="submit"
                                  disabled={isUpdating}
                                >
                                  {isUpdating ? 'Lưu…' : 'Lưu'}
                                </button>
                                <button
                                  className="button button--secondary button--sm"
                                  type="button"
                                  onClick={() => setEditingTaskId(null)}
                                  disabled={isUpdating}
                                >
                                  Hủy
                                </button>
                              </div>
                            </div>
                          </form>
                        )}
                        {error && <p role="alert" className="field-error task-row-error">{error}</p>}
                      </td>

                      {/* Cột 2: Trạng thái */}
                      <td className="task-td task-td--status">
                        <div className="task-status-wrap">
                          <label htmlFor={`task-status-${task.id}`} className="sr-only">
                            Trạng thái công việc {task.title}
                          </label>
                          <select
                            id={`task-status-${task.id}`}
                            className={`task-status-select task-status-select--${task.status.toLowerCase()}`}
                            value={task.status}
                            disabled={saving || isUpdating}
                            aria-busy={isUpdating}
                            onChange={e =>
                              void handleStatusChange(
                                task.id,
                                e.target.value as TaskStatus,
                              )
                            }
                          >
                            {TASK_STATUS_OPTIONS.map(opt => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                          {isUpdating && <span className="status-saving-hint">Lưu…</span>}
                        </div>
                      </td>

                      {/* Cột 3: Hạn */}
                      <td className="task-td task-td--date">
                        {task.dueDate
                          ? <time dateTime={task.dueDate}>{formatCalendarDate(task.dueDate)}</time>
                          : <span className="task-empty-val">Chưa đặt</span>}
                      </td>

                      {/* Cột 4: Giờ ước tính */}
                      <td className="task-td task-td--hours">
                        <span className={task.estimatedHours !== null ? 'task-hours-val' : 'task-empty-val'}>
                          {task.estimatedHours !== null ? `${taskHoursFormat.format(task.estimatedHours)} giờ` : '—'}
                        </span>
                      </td>

                      <td className="task-assignee-cell">
                        <span>{task.assignee?.displayName ?? 'Chưa phân công'}</span>
                        {task.status !== 'DONE' && <button type="button" className="button button--quiet button--sm"
                          aria-label={`Phân công ${task.title}`} disabled={saving || isAnyTaskUpdating}
                          onClick={() => setAssignmentTaskId(task.id)}>{task.assignee ? 'Đổi người' : 'Phân công'}</button>}
                      </td>

                      <td className="task-td task-td--actions">
                        <button
                          className="button button--quiet button--sm task-edit-btn"
                          type="button"
                          onClick={() => {
                            if (isEditing) setEditingTaskId(null)
                            else beginPlanningEdit(task)
                          }}
                          disabled={saving || isAnyTaskUpdating}
                          aria-expanded={isEditing}
                        >
                          {isEditing ? 'Đóng' : 'Sửa'}
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>

            {/* Mobile View: Mỗi Task thành một hàng hai dòng, không tràn ngang */}
            <div className="task-mobile-list" role="list">
              {displayedTasks.map(task => {
                const isUpdating = !!updatingTaskIds[task.id]
                const error = taskErrors[task.id]
                const isEditing = editingTaskId === task.id

                return (
                  <div
                    key={task.id}
                    className="task-mobile-card"
                    role="listitem"
                    data-task-id={task.id}
                    data-status={task.status}
                  >
                    {/* Dòng 1: Tên Task + Trạng thái */}
                    <div className="task-mobile-row1">
                      <span className="task-name">{task.title}</span>
                      <label htmlFor={`m-task-status-${task.id}`} className="visually-hidden">
                        Trạng thái công việc {task.title}
                      </label>
                      <select
                        id={`m-task-status-${task.id}`}
                        className={`task-status-select task-status-select--${task.status.toLowerCase()}`}
                        value={task.status}
                        disabled={saving || isUpdating}
                        aria-busy={isUpdating}
                        onChange={e =>
                          void handleStatusChange(
                            task.id,
                            e.target.value as TaskStatus,
                          )
                        }
                      >
                        {TASK_STATUS_OPTIONS.map(opt => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Dòng 2: Hạn hoàn thành + Giờ ước tính + Nút Sửa */}
                    <div className="task-mobile-row2">
                      <div className="task-mobile-meta">
                        <span>Hạn: {task.dueDate
                          ? <time dateTime={task.dueDate}>{formatCalendarDate(task.dueDate)}</time>
                          : 'Chưa đặt'}</span>
                        <span>·</span>
                        <span>{task.estimatedHours !== null ? `${taskHoursFormat.format(task.estimatedHours)} giờ` : 'Chưa ước tính'}</span>
                      </div>
                      <button
                        className="button button--quiet button--sm task-edit-btn"
                        type="button"
                        aria-expanded={isEditing}
                        onClick={() => {
                          if (isEditing) setEditingTaskId(null)
                          else beginPlanningEdit(task)
                        }}
                        disabled={saving || isAnyTaskUpdating}
                      >
                        {isEditing ? 'Đóng' : 'Sửa'}
                      </button>
                    </div>

                    <div className="task-mobile-row2 task-assignee-cell">
                      <span>{task.assignee?.displayName ?? 'Chưa phân công'}</span>
                      {task.status !== 'DONE' && <button type="button" className="button button--quiet button--sm"
                        aria-label={`Phân công ${task.title}`} disabled={saving || isAnyTaskUpdating}
                        onClick={() => setAssignmentTaskId(task.id)}>{task.assignee ? 'Đổi người' : 'Phân công'}</button>}
                    </div>

                    {/* Form sửa inline trên mobile */}
                    {isEditing && (
                      <form
                        className="task-edit-subform task-edit-subform--mobile"
                        onSubmit={e => void updatePlanning(e, task.id)}
                        noValidate
                      >
                        <div className="task-form-field">
                          <label htmlFor={`m-edit-due-${task.id}`}>Hạn hoàn thành</label>
                          <input
                            id={`m-edit-due-${task.id}`}
                            type="date"
                            value={editDueDate}
                            onChange={e => setEditDueDate(e.target.value)}
                            disabled={isUpdating}
                          />
                        </div>
                        <div className="task-form-field">
                          <label htmlFor={`m-edit-hours-${task.id}`}>Số giờ ước tính</label>
                          <input
                            id={`m-edit-hours-${task.id}`}
                            type="number"
                            min="0"
                            step="any"
                            placeholder="Để trống để xóa"
                            value={editEstimatedHours}
                            onChange={e => setEditEstimatedHours(e.target.value)}
                            disabled={isUpdating}
                          />
                        </div>
                        <div className="task-edit-btns">
                          <button
                            className="button button--primary button--sm"
                            type="submit"
                            disabled={isUpdating}
                          >
                            {isUpdating ? 'Lưu…' : 'Lưu'}
                          </button>
                          <button
                            className="button button--secondary button--sm"
                            type="button"
                            onClick={() => setEditingTaskId(null)}
                            disabled={isUpdating}
                          >
                            Hủy
                          </button>
                        </div>
                      </form>
                    )}

                    {error && <p role="alert" className="field-error task-row-error">{error}</p>}
                  </div>
                )
              })}
            </div>

            <Pagination label="Phân trang công việc" page={currentPage}
              pageCount={totalPages} setPage={setCurrentPage} />
          </div>
        )}
      </section>
      {ready && progress.blocked > 0 && <div className="sprint-risk-callout">
        <p><Icon name="pulse" size={17} /> Có {progress.blocked} công việc bị chặn trong Sprint này.</p>
        <button className="button button--quiet button--sm" type="button" onClick={onOpenRisk}>Mở đánh giá rủi ro <Icon name="arrow" size={16} /></button>
      </div>}
    </div>
  )
}

// ── Main view: PM Chi tiết dự án ─────────────────────────────────────────────

type Project = { id: string; name: string }

interface Props {
  readonly projectId: string
  readonly onBack: () => void
  readonly initialTab?: ProjectTab
  readonly navigationTarget: HTMLDivElement | null
  readonly breadcrumbTarget: HTMLDivElement | null
}

type ResourceMethod = 'recommendation' | 'optimization'

const tabDescriptions: Record<ProjectTab, string> = {
  overview: 'Theo dõi kế hoạch và mở các bước đánh giá, phân bổ của dự án.',
  sprints: 'Quản lý công việc và theo dõi tiến độ Sprint.',
  risk: 'Đánh giá tín hiệu trễ hạn công việc trong 7 ngày tới.',
  resources: 'Đối chiếu nhu cầu kỹ năng với quỹ giờ của tuần làm việc.',
  workflow: 'So sánh phương án giả định trước khi quyết định và áp dụng.',
  history: 'Xem lại quyết định của PM và kết quả áp dụng phân bổ.',
}

export function ProjectDetailView({ projectId, onBack, initialTab = 'overview', navigationTarget, breadcrumbTarget }: Props) {
  const [tab, setTab] = useState<ProjectTab>(initialTab)
  const [historyOpened, setHistoryOpened] = useState(initialTab === 'history')
  const [method, setMethod] = useState<ResourceMethod>('recommendation')
  const [workflow, setWorkflow] = useState<ResourceMethod>('recommendation')
  const [overviewProgressTarget, setOverviewProgressTarget] = useState<HTMLDivElement | null>(null)
  const [recommendationTarget, setRecommendationTarget] = useState<HTMLDivElement | null>(null)
  const [optimizationTarget, setOptimizationTarget] = useState<HTMLDivElement | null>(null)
  const tabs = useRef<Partial<Record<ProjectTab, HTMLButtonElement | null>>>({})
  const mobileNavigation = useRef<HTMLSelectElement>(null)

  function openTab(next: ProjectTab, focus = false) {
    setTab(next)
    if (next === 'history') setHistoryOpened(true)
    if (next !== tab) window.scrollTo(0, 0)
    if (focus) {
      const desktop = tabs.current[next]
      const control = desktop?.getClientRects().length ? desktop : mobileNavigation.current
      control?.focus({ preventScroll: true })
    }
  }

  function openWorkflow(source: ResourceMethod) {
    setWorkflow(source)
    openTab('workflow', true)
  }

  const [project, setProject] = useState<Project | null>(null)
  const [projectError, setProjectError] = useState('')
  const [recommendationsOpened, setRecommendationsOpened] = useState(false)
  const [recommendationInput, setRecommendationInput] = useState<{ skillId: string; weekStart: string; hours: string }>()
  const [recommendationRevision, setRecommendationRevision] = useState(0)
  const [planningWeek, setPlanningWeek] = useState(currentWeekStart)
  const [applyNeedsReconciliation, setApplyNeedsReconciliation] = useState(false)
  const [optimizationOpened, setOptimizationOpened] = useState(false)
  const [confirmedAllocations, setConfirmedAllocations] = useState<Allocation[]>([])
  const [historyRevision, setHistoryRevision] = useState(0)
  const [allocationRevision, setAllocationRevision] = useState(0)
  function changePlanningWeek(week: string) {
    if (applyNeedsReconciliation || week === planningWeek) return
    setRecommendationInput(undefined)
    setPlanningWeek(week)
  }
  function openResourceMethod(source: ResourceMethod) {
    setMethod(source)
    if (source === 'recommendation') setRecommendationsOpened(true)
    else setOptimizationOpened(true)
    openTab('resources', true)
  }
  function allocationConfirmed(allocation: Allocation) {
    setConfirmedAllocations(rows => rows.some(row => row.id === allocation.id) ? rows : [...rows, allocation])
    setAllocationRevision(value => value + 1)
    setHistoryRevision(value => value + 1)
  }
  const [sprints, setSprints] = useState<Sprint[]>([])
  const [selectedSprintId, setSelectedSprintId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [sprintName, setSprintName] = useState('')
  const [savingSprint, setSavingSprint] = useState(false)
  const [sprintFormError, setSprintFormError] = useState('')
  const [showCreateSprint, setShowCreateSprint] = useState(false)
  const [taskDataVersion, setTaskDataVersion] = useState(0)
  const [sprintNotice, setSprintNotice] = useState('')

  const submitting = useRef(false)
  const request = useRef<AbortController | null>(null)

  const load = useCallback(async () => {
    request.current?.abort()
    const ctrl = new AbortController()
    request.current = ctrl
    setLoading(true)
    setLoadError('')
    setProjectError('')
    try {
      const [projRes, sprintRes] = await Promise.all([
        apiFetch(`/api/projects/${projectId}`, { signal: ctrl.signal }),
        apiFetch(`/api/projects/${projectId}/sprints`, { signal: ctrl.signal }),
      ])
      if (!projRes.ok) {
        if (projRes.status === 404) {
          if (!ctrl.signal.aborted) setProjectError('Không tìm thấy dự án.')
          return
        }
        throw new Error('project')
      }
      if (!sprintRes.ok) throw new Error('sprints')
      const [proj, sprintData]: [Project, Sprint[]] = await Promise.all([
        projRes.json() as Promise<Project>,
        sprintRes.json() as Promise<Sprint[]>,
      ])
      if (!ctrl.signal.aborted) {
        setProject(proj)
        setSprints(sprintData)
        setSelectedSprintId(current => {
          if (current && sprintData.some(s => s.id === current)) return current
          return sprintData[0]?.id ?? null
        })
      }
    } catch {
      if (!ctrl.signal.aborted) setLoadError('Không tải được dữ liệu. Vui lòng thử lại.')
    } finally {
      if (!ctrl.signal.aborted) setLoading(false)
    }
  }, [projectId, setSelectedSprintId])

  useEffect(() => {
    // eslint-disable-next-line react/set-state-in-effect
    void load()
    return () => request.current?.abort()
  }, [load])

  async function createSprint(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (submitting.current) return
    setSprintNotice('')
    if (!sprintName.trim()) { setSprintFormError('Tên Sprint không được để trống.'); return }
    submitting.current = true
    setSavingSprint(true)
    setSprintFormError('')
    try {
      const res = await apiFetch(`/api/projects/${projectId}/sprints`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: sprintName.trim() }),
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        const msg: string = Array.isArray(err?.message)
          ? (err.message as string[]).join('; ')
          : (typeof err?.message === 'string' ? err.message : 'Không tạo được Sprint.')
        setSprintFormError(msg)
        return
      }
      const newSprint: Sprint = await res.json()
      setSprintName('')
      setShowCreateSprint(false)
      setSprints(prev => [...prev, newSprint])
      setSelectedSprintId(newSprint.id)
      setSprintNotice(`Đã tạo Sprint ${newSprint.name}.`)
    } catch {
      setSprintFormError('Chưa xác nhận kết quả. Tải lại danh sách trước khi thử lại.')
    } finally {
      submitting.current = false
      setSavingSprint(false)
    }
  }

  if (projectError) {
    return (
      <section aria-label="Chi tiết dự án">
        <button className="back-button" type="button" onClick={onBack}>Danh sách dự án</button>
        <p role="alert" className="feedback-panel feedback-panel--error">{projectError}</p>
      </section>
    )
  }

  const selectedSprint = sprints.find(s => s.id === selectedSprintId) ?? sprints[0] ?? null

  function cancelCreateSprint() {
    setShowCreateSprint(false)
    setSprintFormError('')
  }

  return (
    <section className="project-detail" aria-labelledby="project-detail-title">
      <PageHeading id="project-detail-title"
        title={project?.id === projectId ? project.name : (loading ? 'Đang tải…' : 'Dự án')}
        description={project?.id === projectId ? tabDescriptions[tab] : undefined}
        actions={tab === 'sprints' && project?.id === projectId && !loadError ? (
          <button className="button button--primary" type="button" aria-expanded={showCreateSprint}
            disabled={showCreateSprint || loading} onClick={() => setShowCreateSprint(true)}>
            <Icon name="plus" size={17} /> Tạo Sprint
          </button>
        ) : undefined} />

      {project?.id === projectId && breadcrumbTarget && createPortal(<>
        <button className="breadcrumb-link" type="button" onClick={onBack} aria-label="Danh sách dự án">Dự án</button>
        <Icon name="chevron" size={14} />
        <span className="app-breadcrumb__project-name" title={project.name}>{project.name}</span>
        <Icon name="chevron" size={14} />
        <strong>{projectTabs.find(item => item.id === tab)?.label}</strong>
      </>, breadcrumbTarget)}
      {project?.id === projectId && navigationTarget && createPortal(<>
        <p className="app-sidebar__label">Dự án hiện tại</p>
        <div className="project-tabs" role="tablist" aria-orientation="vertical" aria-label="Dự án hiện tại">
          {projectTabs.map(item => (
            <button className="app-nav__item" key={item.id} ref={element => { tabs.current[item.id] = element }}
              id={`project-tab-${item.id}`} role="tab" type="button" tabIndex={item.id === tab ? 0 : -1}
              aria-label={item.label} title={item.label} aria-selected={item.id === tab} aria-controls={`project-panel-${item.id}`}
              onClick={() => openTab(item.id)}
              onKeyDown={event => {
                const next = keyboardProjectTab(item.id, event.key)
                if (next) { event.preventDefault(); openTab(next, true) }
              }}>
              <Icon name={item.icon} size={17} /> <span>{item.label}</span>
            </button>
          ))}
        </div>
        <label className="mobile-project-navigation">Dự án hiện tại
          <select ref={mobileNavigation} value={tab} aria-controls={`project-panel-${tab}`}
            onChange={event => {
              const selected = projectTabs.find(item => item.id === event.target.value)
              if (selected) openTab(selected.id)
            }}>
            {projectTabs.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
          </select>
        </label>
      </>, navigationTarget)}
      {loading && <p role="status" className="feedback-panel">Đang tải dữ liệu dự án…</p>}
      {!loading && loadError && (
        <div className="feedback-panel feedback-panel--error">
          <p role="alert">{loadError}</p>
          <button className="button button--secondary" type="button" onClick={() => void load()}>Thử lại</button>
        </div>
      )}

      {project?.id === projectId && <>
        <div role="tabpanel" id="project-panel-overview" aria-labelledby="project-tab-overview" tabIndex={0} hidden={tab !== 'overview'}>
          <div className="project-overview-grid">
            <section className="panel overview-sprint">
              <div className="overview-heading"><h2>Kế hoạch Sprint</h2><span>{sprints.length} Sprint trong dự án</span></div>
              {selectedSprint ? <>
                <h3>{selectedSprint.name}</h3>
                <p className="muted">Chỉ số của Sprint đang chọn</p>
                <div className="project-overview__progress" ref={setOverviewProgressTarget} />
              </> : <p className="empty-copy">Dự án chưa có Sprint.</p>}
              <button type="button" className="button button--secondary" onClick={() => openTab('sprints', true)}>
                Xem Sprint và Task <Icon name="arrow" size={16} />
              </button>
            </section>
            <section className="panel overview-risk">
              <div className="overview-heading"><h2><Icon name="pulse" /> Risk Intelligence</h2></div>
              <p>Đánh giá công việc đang mở đến hạn trong 7 ngày tới.</p>
              <button type="button" className="button button--primary" onClick={() => openTab('risk', true)}>Mở rủi ro AI <Icon name="arrow" size={16} /></button>
              <div className="overview-resource">
                <h3>Phương án nguồn lực</h3>
                <div className="action-group">
                  <button type="button" className="button button--secondary button--sm" onClick={() => openResourceMethod('recommendation')}>Đề xuất nhân sự</button>
                  <button type="button" className="button button--secondary button--sm" onClick={() => openResourceMethod('optimization')}>Tối ưu phân bổ</button>
                </div>
              </div>
            </section>
          </div>
          <section className="panel overview-flow">
            <div className="overview-heading"><h2>Quy trình quyết định</h2>
              <button type="button" className="button button--quiet button--sm" onClick={() => openTab('workflow', true)}>Mở What-if <Icon name="arrow" size={16} /></button>
            </div>
            <ol aria-label="Các bước từ đánh giá đến áp dụng">
              {['Rủi ro AI', 'Nguồn lực', 'What-if', 'Quyết định', 'Áp dụng'].map(step => <li key={step}>{step}</li>)}
            </ol>
          </section>
        </div>

        <div role="tabpanel" id="project-panel-risk" aria-labelledby="project-tab-risk" tabIndex={0} hidden={tab !== 'risk'}>
          <ProjectRiskAssessment key={projectId} projectId={projectId} taskDataVersion={taskDataVersion} visible={tab === 'risk'}
            onOpenResources={() => openTab('resources', true)} />
        </div>

        <div role="tabpanel" id="project-panel-resources" aria-labelledby="project-tab-resources" tabIndex={0} hidden={tab !== 'resources'}>
          <div className="resource-method" role="group" aria-label="Cách lập phương án">
            <button type="button" className="button button--secondary" aria-pressed={recommendationsOpened && method === 'recommendation'}
              onClick={() => { setMethod('recommendation'); setRecommendationsOpened(true) }}>Đề xuất nhân sự</button>
            <button type="button" className="button button--secondary" aria-pressed={method === 'optimization'}
              onClick={() => { setMethod('optimization'); setOptimizationOpened(true) }}>Tối ưu phân bổ</button>
          </div>
          {!recommendationsOpened && !optimizationOpened && (
            <div className="empty-state"><h2>Lập phương án nguồn lực</h2>
              <p>Chọn Đề xuất nhân sự cho một kỹ năng hoặc Tối ưu phân bổ khi nhiều kỹ năng dùng chung quỹ giờ.</p></div>
          )}
          {recommendationsOpened && <div hidden={method !== 'recommendation'}>
            <ProjectResourceRecommendations key={planningWeek + ':' + recommendationRevision} projectId={projectId} initial={recommendationInput}
              weekStart={planningWeek} onWeekChange={changePlanningWeek} weekLocked={applyNeedsReconciliation}
              workflowTarget={recommendationTarget} onOpenWorkflow={() => openWorkflow('recommendation')} allocations={confirmedAllocations}
              onDecisionSaved={() => setHistoryRevision(value => value + 1)}
              onShowHistory={() => openTab('history', true)} />
          </div>}
          {optimizationOpened && <div hidden={method !== 'optimization'}>
            <ProjectResourceOptimization key={planningWeek} projectId={projectId} allocations={confirmedAllocations} onApplied={allocationConfirmed}
              weekStart={planningWeek} onWeekChange={changePlanningWeek} applyNeedsReconciliation={applyNeedsReconciliation}
              setApplyNeedsReconciliation={setApplyNeedsReconciliation}
              workflowTarget={optimizationTarget} onOpenWorkflow={() => openWorkflow('optimization')}
              onDecisionSaved={() => setHistoryRevision(value => value + 1)}
              onShowHistory={() => openTab('history', true)}
              onReturnToResources={() => openTab('resources', true)}
              onRecommendation={initial => {
                setRecommendationInput(initial)
                setRecommendationRevision(value => value + 1)
                setRecommendationsOpened(true)
                setMethod('recommendation')
              }} />
          </div>}
        </div>

        <div role="tabpanel" id="project-panel-workflow" aria-labelledby="project-tab-workflow" tabIndex={0} hidden={tab !== 'workflow'}>
          {(recommendationsOpened || optimizationOpened) && <div className="resource-method" role="group" aria-label="Nguồn phương án What-if">
            {recommendationsOpened && <button type="button" className="button button--secondary"
              aria-pressed={workflow === 'recommendation'} onClick={() => setWorkflow('recommendation')}>Từ đề xuất nhân sự</button>}
            {optimizationOpened && <button type="button" className="button button--secondary"
              aria-pressed={workflow === 'optimization'} onClick={() => setWorkflow('optimization')}>Từ tối ưu phân bổ</button>}
          </div>}
          <div ref={setRecommendationTarget} className="workflow-content" hidden={workflow !== 'recommendation'} />
          <div ref={setOptimizationTarget} className="workflow-content" hidden={workflow !== 'optimization'} />
          <div className="empty-state workflow-empty">
            <h2>Chọn phương án để mô phỏng</h2>
            <p>Mở một ứng viên hoặc phương án tối ưu từ tab Nguồn lực.</p>
            <button type="button" className="button button--secondary" onClick={() => openTab('resources', true)}>Về nguồn lực</button>
          </div>
        </div>

        <div role="tabpanel" id="project-panel-history" aria-labelledby="project-tab-history" tabIndex={0} hidden={tab !== 'history'}>
          {historyOpened && <>
            <ProjectDecisionHistory key={historyRevision} projectId={projectId} onApplied={allocationConfirmed} />
            <ProjectAllocationHistory key={allocationRevision} projectId={projectId} />
          </>}
        </div>

        <div role="tabpanel" id="project-panel-sprints" aria-labelledby="project-tab-sprints" tabIndex={0} hidden={tab !== 'sprints'}>
          {sprintNotice && <p role="status" className="feedback-panel feedback-panel--success">{sprintNotice}</p>}
          {!loading && !loadError && <>
            {showCreateSprint && (
              <form className="panel sprint-add-form" onSubmit={createSprint} noValidate>
                <label htmlFor="sprint-name-input">Tên Sprint</label>
                <input id="sprint-name-input" value={sprintName} onChange={e => setSprintName(e.target.value)}
                  disabled={savingSprint} required autoFocus
                  aria-invalid={!!sprintFormError} aria-describedby={sprintFormError ? 'sprint-form-error' : undefined} />
                <div className="action-group">
                  <button className="button button--primary" type="submit" disabled={savingSprint}>
                    {savingSprint ? 'Đang tạo…' : 'Tạo Sprint'}
                  </button>
                  <button className="button button--secondary" type="button" onClick={cancelCreateSprint} disabled={savingSprint}>Hủy</button>
                </div>
                {sprintFormError && <p role="alert" className="field-error" id="sprint-form-error">{sprintFormError}</p>}
              </form>
            )}
            {selectedSprint ? (
              <SelectedSprintWorkspace key={selectedSprint.id} sprint={selectedSprint}
                onTaskDataChanged={() => setTaskDataVersion(current => current + 1)}
                overviewProgressTarget={overviewProgressTarget} onOpenRisk={() => openTab('risk', true)}
                selector={<label className="sprint-select">Sprint đang xem
                  <select value={selectedSprint.id} onChange={event => setSelectedSprintId(event.target.value)}>
                    {sprints.map(sprint => <option key={sprint.id} value={sprint.id}>{sprint.name}</option>)}
                  </select>
                </label>} />
            ) : <div className="empty-state"><h2>Chưa có Sprint</h2><p>Tạo Sprint để lên kế hoạch công việc cho dự án.</p></div>}
          </>}
        </div>
      </>}
    </section>
  )
}
