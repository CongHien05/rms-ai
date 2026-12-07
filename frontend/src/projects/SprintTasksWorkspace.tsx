import { apiFetch } from '../auth/session.ts'
import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import {
  Avatar,
  Button,
  Card,
  CardBody,
  DataTable,
  DatePicker,
  EmptyState,
  ErrorState,
  Field,
  Icon,
  Input,
  KpiCard,
  Modal,
  ProgressBar,
  SearchInput,
  Select,
  Skeleton,
  StatusBadge,
  useToast,
} from '../components/ui'
import { formatCalendarDate } from '../layout/formatCalendarDate'
import { taskDeadlineBadge, vietnamTodayIso } from '../layout/calendarUrgency'
import { Pagination } from '../layout/Pagination'
import { matchesVietnameseText } from '../layout/matchesVietnameseText'
import { TaskDetailDrawer, type SprintTaskItem } from './TaskDetailDrawer'
import { TaskLoadGuard } from './taskLoadGuard'
import { buildTaskPlanningPayload, applyConfirmedTaskUpdate, type TaskPlanningPayload } from './taskPlanning'
import { summarizeTaskProgress, type TaskProgress, type TaskStatus } from './taskProgress'

export type SprintSummaryItem = { id: string; projectId: string; name: string }

const TASK_STATUS_OPTIONS: {
  value: TaskStatus
  label: string
  tone: 'neutral' | 'info' | 'warning' | 'success'
}[] = [
  { value: 'TODO', label: 'Chưa làm', tone: 'neutral' },
  { value: 'IN_PROGRESS', label: 'Đang làm', tone: 'info' },
  { value: 'BLOCKED', label: 'Bị chặn', tone: 'warning' },
  { value: 'DONE', label: 'Hoàn thành', tone: 'success' },
]

const PAGE_SIZE = 10
const taskHoursFormat = new Intl.NumberFormat('vi-VN', { maximumSignificantDigits: 15 })

interface SprintWorkspaceProps {
  readonly sprint: SprintSummaryItem
  readonly overviewProgressTarget: HTMLDivElement | null
  readonly selector: ReactNode
  readonly onOpenRisk: () => void
  readonly onTaskDataChanged: () => void
}

export function SprintTasksWorkspace({
  sprint,
  overviewProgressTarget,
  selector,
  onOpenRisk,
  onTaskDataChanged,
}: SprintWorkspaceProps) {
  const toast = useToast()
  const [tasks, setTasks] = useState<SprintTaskItem[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [viewMode, setViewMode] = useState<'table' | 'kanban'>('table')
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<'ALL' | TaskStatus>('ALL')
  const [assigneeFilter, setAssigneeFilter] = useState<string>('ALL')
  const [sortBy, setSortBy] = useState<'default' | 'due-asc' | 'hours-desc' | 'status'>('default')
  const [draggingTaskId, setDraggingTaskId] = useState<string | null>(null)
  const [dragOverColumn, setDragOverColumn] = useState<TaskStatus | null>(null)

  const [title, setTitle] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [estimatedHours, setEstimatedHours] = useState('')
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const [showCreateTask, setShowCreateTask] = useState(false)

  const [drawerTaskId, setDrawerTaskId] = useState<string | null>(null)
  const [updatingTaskIds, setUpdatingTaskIds] = useState<Record<string, boolean>>({})
  const [taskErrors, setTaskErrors] = useState<Record<string, string>>({})
  const [currentPage, setCurrentPage] = useState(1)

  const submitting = useRef(false)
  const updatingTasksRef = useRef<Set<string>>(new Set())
  const loadGuardRef = useRef(new TaskLoadGuard())
  const request = useRef<AbortController | null>(null)

  const isAnyTaskUpdating = Object.keys(updatingTaskIds).length > 0
  const progress: TaskProgress = summarizeTaskProgress(tasks)

  const load = useCallback(
    async (keepPage = false) => {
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
        const data: SprintTaskItem[] = await res.json()
        if (!ctrl.signal.aborted && loadGuardRef.current.canApplyLoad(loadRevision)) {
          setTasks(
            data.map(item => ({
              ...item,
              status: item.status || 'TODO',
              dueDate: item.dueDate ?? null,
              estimatedHours: item.estimatedHours ?? null,
            })),
          )
          if (!keepPage) setCurrentPage(1)
        }
      } catch {
        if (!ctrl.signal.aborted) setLoadError('Không tải được danh sách công việc.')
      } finally {
        if (request.current === ctrl) {
          request.current = null
          setLoading(false)
        }
      }
    },
    [sprint.id],
  )

  useEffect(() => {
    // eslint-disable-next-line react/set-state-in-effect
    void load()
    return () => request.current?.abort()
  }, [load])

  async function refreshTasks(notice = '') {
    onTaskDataChanged()
    if (notice) toast.push(notice, 'success')
    await load(true)
  }

  async function create(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (submitting.current || loading || updatingTasksRef.current.size > 0) return
    if (!title.trim()) {
      setFormError('Tên công việc không được để trống.')
      return
    }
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
          : typeof err?.message === 'string'
            ? err.message
            : 'Tạo công việc thất bại.'
        setFormError(msg)
        return
      }
      const created: SprintTaskItem = await res.json()
      setTasks(prev => [
        ...prev,
        {
          ...created,
          status: created.status || 'TODO',
          dueDate: created.dueDate ?? null,
          estimatedHours: created.estimatedHours ?? null,
        },
      ])
      setTitle('')
      setDueDate('')
      setEstimatedHours('')
      setShowCreateTask(false)
      onTaskDataChanged()
      toast.push(`Đã tạo công việc "${created.title}".`, 'success')
    } catch {
      setFormError('Chưa xác nhận kết quả. Tải lại trước khi thử lại.')
    } finally {
      submitting.current = false
      setSaving(false)
    }
  }

  async function patchTask(
    taskId: string,
    payload: Partial<Pick<SprintTaskItem, 'status' | 'dueDate' | 'estimatedHours'>>,
    fallbackError: string,
  ): Promise<SprintTaskItem | null> {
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
          : typeof err?.message === 'string'
            ? err.message
            : fallbackError
        throw new Error(msg)
      }
      const updated: SprintTaskItem = await res.json()
      setTasks(prev =>
        applyConfirmedTaskUpdate(prev, {
          ...updated,
          status: updated.status || 'TODO',
          dueDate: updated.dueDate ?? null,
          estimatedHours: updated.estimatedHours ?? null,
        }),
      )
      onTaskDataChanged()
      return updated
    } catch (err: unknown) {
      if (!(err instanceof Error) || err instanceof TypeError) refresh = true
      const message = err instanceof Error ? err.message : fallbackError
      setTaskErrors(prev => ({ ...prev, [taskId]: message }))
      toast.push(message, 'error')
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
    const current = tasks.find(item => item.id === taskId)
    if (!current || current.status === newStatus) return
    void patchTask(taskId, { status: newStatus }, 'Cập nhật trạng thái thất bại. Đã giữ trạng thái cũ.')
  }

  const assignees = Array.from(
    new Map(
      tasks
        .filter((t): t is SprintTaskItem & { assignee: NonNullable<SprintTaskItem['assignee']> } => !!t.assignee)
        .map(t => [t.assignee.employeeId, t.assignee]),
    ).values(),
  )

  const todayIso = vietnamTodayIso()
  const statusRank: Record<TaskStatus, number> = { BLOCKED: 0, IN_PROGRESS: 1, TODO: 2, DONE: 3 }
  const filteredTasks = tasks
    .filter(t => (statusFilter === 'ALL' ? true : t.status === statusFilter))
    .filter(t => {
      if (assigneeFilter === 'ALL') return true
      if (assigneeFilter === 'UNASSIGNED') return !t.assignee
      return t.assignee?.employeeId === assigneeFilter
    })
    .filter(t => (query.trim() ? matchesVietnameseText(t.title, query) : true))
    .sort((a, b) => {
      if (sortBy === 'due-asc') {
        if (!a.dueDate && !b.dueDate) return 0
        if (!a.dueDate) return 1
        if (!b.dueDate) return -1
        return a.dueDate.localeCompare(b.dueDate)
      }
      if (sortBy === 'hours-desc') return (b.estimatedHours ?? -1) - (a.estimatedHours ?? -1)
      if (sortBy === 'status') return statusRank[a.status] - statusRank[b.status]
      return 0
    })

  const totalPages = Math.max(1, Math.ceil(filteredTasks.length / PAGE_SIZE))
  const safePage = Math.min(currentPage, totalPages)
  const displayedTasks = filteredTasks.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)
  const drawerTask = tasks.find(t => t.id === drawerTaskId) ?? null
  const ready = !loading && !loadError
  const progressMessage = loading
    ? 'Đang tải công việc…'
    : loadError
      ? 'Chưa tải được tiến độ công việc'
      : progress.total
        ? `${progress.completed}/${progress.total} công việc hoàn thành`
        : 'Sprint này chưa có công việc.'

  return (
    <div className="sprint-workspace" data-sprint-id={sprint.id}>
      {overviewProgressTarget &&
        createPortal(
          ready ? (
            <>
              <dl className="overview-metrics">
                <div>
                  <dt>Công việc</dt>
                  <dd>{progress.total}</dd>
                </div>
                <div>
                  <dt>Hoàn thành</dt>
                  <dd>{progress.completed}</dd>
                </div>
                <div>
                  <dt>Bị chặn</dt>
                  <dd>{progress.blocked}</dd>
                </div>
                <div>
                  <dt>Tiến độ Sprint</dt>
                  <dd>{progress.completionRate}%</dd>
                </div>
              </dl>
              {!!progress.total && (
                <div style={{ marginTop: 12 }}>
                  <ProgressBar
                    value={progress.completionRate}
                    max={100}
                    label={`Tiến độ hoàn thành ${sprint.name}`}
                    tone={progress.completionRate === 100 ? 'success' : 'primary'}
                  />
                </div>
              )}
              <p className="muted" style={{ marginTop: 8 }}>
                {progressMessage}
              </p>
            </>
          ) : (
            <p className="muted" role="status">
              {progressMessage}
            </p>
          ),
          overviewProgressTarget,
        )}

      {ready && (
        <div className="sprint-kpi-row" aria-label="Chỉ số Sprint đang chọn">
          <KpiCard label="Tổng công việc" value={progress.total} icon="tasks" tone="primary" />
          <KpiCard label="Hoàn thành" value={progress.completed} icon="check" tone="success" />
          <KpiCard
            label="Bị chặn"
            value={progress.blocked}
            icon="alert"
            tone={progress.blocked > 0 ? 'warning' : 'neutral'}
          />
          <KpiCard
            label="Tiến độ Sprint"
            value={`${progress.completionRate}%`}
            meta={
              <ProgressBar
                value={progress.completionRate}
                max={100}
                label={`Tiến độ ${sprint.name}`}
                tone={progress.completionRate === 100 ? 'success' : 'primary'}
              />
            }
            icon="pulse"
            tone="info"
          />
        </div>
      )}

      {ready && progress.blocked > 0 && (
        <div className="ui-alert ui-alert--warning">
          <div className="action-group">
            <Icon name="alert" size={17} />
            <span>
              Có <strong>{progress.blocked} công việc bị chặn</strong> trong Sprint <strong>{sprint.name}</strong> có thể ảnh hưởng tín hiệu trễ hạn.
            </span>
          </div>
          <Button variant="secondary" size="sm" iconRight="arrow" onClick={onOpenRisk}>
            Mở đánh giá rủi ro
          </Button>
        </div>
      )}

      <Card>
        <div className="sprint-toolbar">
          <div className="sprint-toolbar__header">
            <div className="sprint-toolbar__left">
              {selector}
              <span className="muted tabular-nums" role="status">
                {filteredTasks.length} / {tasks.length} công việc
              </span>
            </div>

            <div className="sprint-toolbar__right">
              <div className="ui-segmented" role="group" aria-label="Chế độ xem công việc">
                <button
                  type="button"
                  className="ui-segmented__item"
                  aria-pressed={viewMode === 'table'}
                  onClick={() => setViewMode('table')}
                >
                  <Icon name="table" size={14} /> Bảng
                </button>
                <button
                  type="button"
                  className="ui-segmented__item"
                  aria-pressed={viewMode === 'kanban'}
                  onClick={() => setViewMode('kanban')}
                >
                  <Icon name="kanban" size={14} /> Kanban
                </button>
              </div>
              <Button
                variant="secondary"
                size="sm"
                iconLeft="reload"
                onClick={() => void refreshTasks()}
                disabled={loading || saving || isAnyTaskUpdating}
              >
                Làm mới
              </Button>
              <Button
                variant="primary"
                size="sm"
                iconLeft="plus"
                onClick={() => {
                  setFormError('')
                  setShowCreateTask(true)
                }}
                disabled={saving || loading || isAnyTaskUpdating}
              >
                Tạo công việc
              </Button>
            </div>
          </div>

          <div className="sprint-toolbar__filters">
            <SearchInput
              value={query}
              onChangeValue={val => {
                setQuery(val)
                setCurrentPage(1)
              }}
              placeholder="Tìm công việc…"
              ariaLabel="Tìm công việc trong Sprint"
              className="sprint-search-input"
            />
            <Select
              aria-label="Lọc theo trạng thái"
              value={statusFilter}
              onChange={event => {
                setStatusFilter(event.target.value as 'ALL' | TaskStatus)
                setCurrentPage(1)
              }}
              style={{ width: 156 }}
            >
              <option value="ALL">Mọi trạng thái</option>
              {TASK_STATUS_OPTIONS.map(opt => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </Select>
            <Select
              aria-label="Lọc theo người phụ trách"
              value={assigneeFilter}
              onChange={event => {
                setAssigneeFilter(event.target.value)
                setCurrentPage(1)
              }}
              style={{ width: 176 }}
            >
              <option value="ALL">Mọi người phụ trách</option>
              <option value="UNASSIGNED">Chưa phân công</option>
              {assignees.map(a => (
                <option key={a.employeeId} value={a.employeeId}>
                  {a.displayName}
                </option>
              ))}
            </Select>
            <Select
              aria-label="Sắp xếp công việc"
              value={sortBy}
              onChange={event => {
                setSortBy(event.target.value as typeof sortBy)
                setCurrentPage(1)
              }}
              style={{ width: 165 }}
            >
              <option value="default">Thứ tự mặc định</option>
              <option value="due-asc">Hạn sớm nhất</option>
              <option value="hours-desc">Giờ ước tính ↓</option>
              <option value="status">Ưu tiên trạng thái</option>
            </Select>
            {(query.trim() !== '' || statusFilter !== 'ALL' || assigneeFilter !== 'ALL' || sortBy !== 'default') && (
              <Button
                variant="ghost"
                size="sm"
                iconLeft="x"
                onClick={() => {
                  setQuery('')
                  setStatusFilter('ALL')
                  setAssigneeFilter('ALL')
                  setSortBy('default')
                  setCurrentPage(1)
                }}
              >
                Xóa lọc
              </Button>
            )}
          </div>
        </div>

        <Modal
          open={showCreateTask}
          title={`Tạo công việc mới · ${sprint.name}`}
          onClose={() => {
            if (!saving) {
              setShowCreateTask(false)
              setFormError('')
            }
          }}
          footer={
            <>
              <Button
                variant="secondary"
                disabled={saving}
                onClick={() => {
                  setShowCreateTask(false)
                  setFormError('')
                }}
              >
                Hủy
              </Button>
              <Button variant="primary" type="submit" form="create-task-modal-form" loading={saving}>
                {saving ? 'Đang tạo…' : 'Tạo công việc'}
              </Button>
            </>
          }
        >
          <form id="create-task-modal-form" onSubmit={create} noValidate style={{ display: 'grid', gap: 14 }}>
            <Field label="Tên công việc" htmlFor={`task-title-${sprint.id}`} error={formError}>
              <Input
                id={`task-title-${sprint.id}`}
                placeholder="Nhập tên công việc…"
                value={title}
                onChange={e => setTitle(e.target.value)}
                disabled={saving || isAnyTaskUpdating}
                autoFocus
                required
                aria-invalid={!!formError}
              />
            </Field>
            <div className="task-drawer-fields">
              <Field label="Hạn hoàn thành" htmlFor={`task-due-date-${sprint.id}`}>
                <DatePicker
                  id={`task-due-date-${sprint.id}`}
                  value={dueDate}
                  onChange={e => setDueDate(e.target.value)}
                  disabled={saving || isAnyTaskUpdating}
                />
              </Field>
              <Field label="Giờ ước tính" htmlFor={`task-estimated-hours-${sprint.id}`}>
                <Input
                  id={`task-estimated-hours-${sprint.id}`}
                  type="number"
                  min="0"
                  step="any"
                  placeholder="Ví dụ: 3.5"
                  value={estimatedHours}
                  onChange={e => setEstimatedHours(e.target.value)}
                  disabled={saving || isAnyTaskUpdating}
                />
              </Field>
            </div>
          </form>
        </Modal>

        {loading && (
          <CardBody>
            <div className="ui-skeleton-grid" role="status" aria-label="Đang tải công việc">
              <Skeleton height={44} />
              <Skeleton height={44} />
              <Skeleton height={44} />
            </div>
          </CardBody>
        )}

        {!loading && loadError && (
          <CardBody>
            <ErrorState message={loadError} onRetry={() => void load()} />
          </CardBody>
        )}

        {!loading && !loadError && tasks.length === 0 && (
          <CardBody>
            <EmptyState
              icon="tasks"
              title="Sprint này chưa có công việc"
              description="Tạo công việc đầu tiên để theo dõi tiến độ và đánh giá tín hiệu trễ hạn."
              action={
                <Button variant="primary" iconLeft="plus" onClick={() => setShowCreateTask(true)}>
                  Tạo công việc
                </Button>
              }
            />
          </CardBody>
        )}

        {!loading && !loadError && tasks.length > 0 && filteredTasks.length === 0 && (
          <CardBody>
            <EmptyState
              icon="search"
              title="Không có công việc khớp bộ lọc"
              description="Thử xóa bộ lọc trạng thái, người phụ trách hoặc từ khóa tìm kiếm."
              action={
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setQuery('')
                    setStatusFilter('ALL')
                    setAssigneeFilter('ALL')
                    setCurrentPage(1)
                  }}
                >
                  Xóa bộ lọc
                </Button>
              }
            />
          </CardBody>
        )}

        {!loading && !loadError && filteredTasks.length > 0 && viewMode === 'kanban' && (
          <CardBody>
            <div className="kanban-board" role="region" aria-label={`Kanban board ${sprint.name}`}>
              {TASK_STATUS_OPTIONS.map(col => {
                const colTasks = filteredTasks.filter(t => t.status === col.value)
                const isDropTarget = dragOverColumn === col.value
                return (
                  <section
                    key={col.value}
                    className={`kanban-column ${isDropTarget ? 'kanban-column--active' : ''}`}
                    data-status={col.value}
                    aria-label={col.label}
                    onDragOver={event => {
                      event.preventDefault()
                      if (dragOverColumn !== col.value) setDragOverColumn(col.value)
                    }}
                    onDragLeave={() => setDragOverColumn(null)}
                    onDrop={event => {
                      event.preventDefault()
                      const droppedId = event.dataTransfer.getData('text/plain') || draggingTaskId
                      setDraggingTaskId(null)
                      setDragOverColumn(null)
                      if (droppedId) handleStatusChange(droppedId, col.value)
                    }}
                  >
                    <header className="kanban-column__header">
                      <StatusBadge tone={col.tone} label={col.label} />
                      <span className="kanban-column__count tabular-nums">{colTasks.length}</span>
                    </header>

                    <div className="kanban-column__cards">
                      {colTasks.length === 0 ? (
                        <p className="kanban-column__empty">Không có công việc</p>
                      ) : (
                        colTasks.map(task => {
                          const isUpdating = !!updatingTaskIds[task.id]
                          const err = taskErrors[task.id]
                          return (
                            <article
                              key={task.id}
                              className="kanban-card"
                              data-status={task.status}
                              draggable={!isUpdating}
                              onDragStart={event => {
                                setDraggingTaskId(task.id)
                                event.dataTransfer.setData('text/plain', task.id)
                              }}
                              onDragEnd={() => {
                                setDraggingTaskId(null)
                                setDragOverColumn(null)
                              }}
                            >
                              <div className="kanban-card__top">
                                <button
                                  type="button"
                                  className="kanban-card__title"
                                  onClick={() => setDrawerTaskId(task.id)}
                                >
                                  {task.title}
                                </button>
                              </div>

                              <div className="kanban-card__meta">
                                <span>
                                  <Icon name="calendar" size={13} />{' '}
                                  {task.dueDate ? formatCalendarDate(task.dueDate) : 'Chưa đặt hạn'}
                                </span>
                                {(() => {
                                  const urgency = taskDeadlineBadge(task.dueDate, task.status, todayIso)
                                  return urgency ? (
                                    <StatusBadge tone={urgency.tone} label={urgency.label} />
                                  ) : null
                                })()}
                                {task.estimatedHours !== null && (
                                  <span className="tabular-nums">
                                    <Icon name="clock" size={13} /> {taskHoursFormat.format(task.estimatedHours)} giờ
                                  </span>
                                )}
                              </div>

                              <div className="kanban-card__footer">
                                <div className="action-group">
                                  {task.assignee ? (
                                    <>
                                      <Avatar name={task.assignee.displayName} size="sm" />
                                      <span className="kanban-card__assignee">{task.assignee.displayName}</span>
                                    </>
                                  ) : (
                                    <span className="muted">Chưa phân công</span>
                                  )}
                                </div>
                                <Button
                                  variant="quiet"
                                  size="sm"
                                  onClick={() => setDrawerTaskId(task.id)}
                                  aria-label={`Chi tiết ${task.title}`}
                                >
                                  Chi tiết
                                </Button>
                              </div>
                              {err && (
                                <p role="alert" className="field-error">
                                  {err}
                                </p>
                              )}
                            </article>
                          )
                        })
                      )}
                    </div>
                  </section>
                )
              })}
            </div>
          </CardBody>
        )}

        {!loading && !loadError && filteredTasks.length > 0 && viewMode === 'table' && (
          <>
            <DataTable ariaLabel={`Danh sách công việc của ${sprint.name}`} className="task-table-modern" stickyHeader>
              <thead>
                <tr>
                  <th scope="col">Tên công việc</th>
                  <th scope="col">Trạng thái</th>
                  <th scope="col">Hạn hoàn thành</th>
                  <th scope="col">Ước tính</th>
                  <th scope="col">Người phụ trách</th>
                  <th scope="col" className="text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {displayedTasks.map(task => {
                  const isUpdating = !!updatingTaskIds[task.id]
                  const error = taskErrors[task.id]
                  return (
                    <tr key={task.id} data-task-id={task.id} data-status={task.status}>
                      <th scope="row">
                        <button
                          type="button"
                          className="portfolio-project-link"
                          onClick={() => setDrawerTaskId(task.id)}
                        >
                          {task.title}
                        </button>
                        {error && (
                          <p role="alert" className="field-error" style={{ marginTop: 4 }}>
                            {error}
                          </p>
                        )}
                      </th>
                      <td data-label="Trạng thái" className="nowrap">
                        <label htmlFor={`task-status-${task.id}`} className="sr-only">
                          Trạng thái công việc {task.title}
                        </label>
                        <select
                          id={`task-status-${task.id}`}
                          className={`task-status-select task-status-select--${task.status.toLowerCase()}`}
                          value={task.status}
                          disabled={saving || isUpdating}
                          aria-busy={isUpdating}
                          onChange={e => handleStatusChange(task.id, e.target.value as TaskStatus)}
                        >
                          {TASK_STATUS_OPTIONS.map(opt => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td data-label="Hạn hoàn thành" className="nowrap tabular-nums">
                        <div className="action-group" style={{ gap: 6 }}>
                          {task.dueDate ? (
                            <time dateTime={task.dueDate}>{formatCalendarDate(task.dueDate)}</time>
                          ) : (
                            <span className="muted">Chưa đặt</span>
                          )}
                          {(() => {
                            const urgency = taskDeadlineBadge(task.dueDate, task.status, todayIso)
                            return urgency ? <StatusBadge tone={urgency.tone} label={urgency.label} /> : null
                          })()}
                        </div>
                      </td>
                      <td data-label="Ước tính" className="nowrap tabular-nums">
                        {task.estimatedHours !== null ? (
                          <span>{taskHoursFormat.format(task.estimatedHours)} giờ</span>
                        ) : (
                          <span className="muted">—</span>
                        )}
                      </td>
                      <td data-label="Người phụ trách">
                        {task.assignee ? (
                          <div className="action-group">
                            <Avatar name={task.assignee.displayName} size="sm" />
                            <span>{task.assignee.displayName}</span>
                          </div>
                        ) : (
                          <span className="muted">Chưa phân công</span>
                        )}
                      </td>
                      <td className="text-right nowrap">
                        <div className="action-group" style={{ justifyContent: 'flex-end' }}>
                          {task.status !== 'DONE' && (
                            <Button
                              variant="quiet"
                              size="sm"
                              aria-label={`Phân công ${task.title}`}
                              disabled={saving || isAnyTaskUpdating}
                              onClick={() => setDrawerTaskId(task.id)}
                            >
                              {task.assignee ? 'Đổi người' : 'Phân công'}
                            </Button>
                          )}
                          <Button
                            variant="secondary"
                            size="sm"
                            disabled={saving || isAnyTaskUpdating}
                            onClick={() => setDrawerTaskId(task.id)}
                          >
                            Chi tiết
                          </Button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </DataTable>
            <Pagination
              label="Phân trang công việc"
              page={safePage}
              pageCount={totalPages}
              setPage={setCurrentPage}
            />
          </>
        )}
      </Card>

      <TaskDetailDrawer
        key={drawerTask ? `${drawerTask.id}:${drawerTask.workflowRevision}` : 'closed'}
        task={drawerTask}
        sprintId={sprint.id}
        updating={drawerTask ? !!updatingTaskIds[drawerTask.id] : false}
        error={drawerTask ? taskErrors[drawerTask.id] : undefined}
        onClose={() => setDrawerTaskId(null)}
        onPatchTask={patchTask}
        onRefresh={refreshTasks}
      />
    </div>
  )
}
