import { useRef, useState } from 'react'
import { apiFetch } from '../auth/session.ts'
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  EmptyState,
  Icon,
  KpiCard,
  SearchInput,
  Select,
  StatusBadge,
  useToast,
} from '../components/ui'
import { HrReadStatus } from '../hr-workspace/HrReadStatus'
import { useHrData } from '../hr-workspace/useHrData'
import { taskDeadlineBadge, vietnamTodayIso } from '../layout/calendarUrgency'
import { formatCalendarDate } from '../layout/formatCalendarDate'
import { matchesVietnameseText } from '../layout/matchesVietnameseText'
import type { TaskStatus } from '../projects/taskProgress'
import {
  devTaskLabels as labels,
  devTaskTransitions as transitions,
  formatDevTasksCountLabel,
  readDevTasks,
  type DevTask,
} from './dev-tasks'

const statusTone: Record<TaskStatus, 'neutral' | 'info' | 'warning' | 'success'> = {
  TODO: 'neutral',
  IN_PROGRESS: 'info',
  BLOCKED: 'warning',
  DONE: 'success',
}

const kanbanOrder: TaskStatus[] = ['TODO', 'IN_PROGRESS', 'BLOCKED', 'DONE']

export function DevTasks({
  compact = false,
  onOpenFull,
}: {
  compact?: boolean
  onOpenFull?: () => void
}) {
  const toast = useToast()
  const [offset, setOffset] = useState(0)
  const [viewMode, setViewMode] = useState<'list' | 'kanban'>('list')
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<'ALL' | TaskStatus>('ALL')
  const [sortBy, setSortBy] = useState<'default' | 'due-asc' | 'status'>('default')
  const { state, retry } = useHrData(`/api/auth/me/tasks?limit=20&offset=${offset}`, readDevTasks)
  const [savingId, setSavingId] = useState<string | null>(null)
  const saving = useRef(false)
  const [notice, setNotice] = useState<{ text: string; error: boolean } | null>(null)

  function refresh() {
    if (offset) setOffset(0)
    else retry()
  }

  async function update(task: DevTask, status: TaskStatus) {
    if (saving.current) return
    saving.current = true
    setSavingId(task.id)
    setNotice(null)
    try {
      const response = await apiFetch(`/api/auth/me/tasks/${task.id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, expectedRevision: task.workflowRevision }),
      })
      if (response.ok) {
        toast.push('Đã cập nhật trạng thái công việc.', 'success')
        setNotice({ text: 'Đã cập nhật trạng thái công việc.', error: false })
        refresh()
      } else if (response.status === 409 || response.status === 404 || response.status === 503) {
        const msg = 'Công việc đã thay đổi hoặc cập nhật chưa được xác nhận. Kiểm tra lại danh sách.'
        toast.push(msg, 'error')
        setNotice({ text: msg, error: true })
        refresh()
      } else {
        setNotice({ text: 'Không cập nhật được trạng thái.', error: true })
      }
    } catch {
      const msg = 'Mất kết nối khi lưu. Hãy kiểm tra trạng thái sau khi tải lại.'
      toast.push(msg, 'error')
      setNotice({ text: msg, error: true })
      refresh()
    } finally {
      saving.current = false
      setSavingId(null)
    }
  }

  return (
    <Card ariaLabel="Công việc được giao">
      <CardHeader
        title="Công việc được giao cho tôi"
        subtitle={
          compact
            ? 'Tổng hợp các công việc hiện tại và thao tác cập nhật nhanh trạng thái.'
            : 'Chỉ hiển thị các công việc đã phân công cho bạn.'
        }
        actions={
          <div className="action-group">
            {!compact && (
              <div className="ui-segmented" role="group" aria-label="Chế độ xem công việc DEV">
                <button
                  type="button"
                  className="ui-segmented__item"
                  aria-pressed={viewMode === 'list'}
                  onClick={() => setViewMode('list')}
                >
                  <Icon name="table" size={14} /> Danh sách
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
            )}
            {compact && onOpenFull && (
              <Button variant="quiet" size="sm" iconRight="arrow" onClick={onOpenFull}>
                Xem chi tiết
              </Button>
            )}
            <Button
              variant="secondary"
              size="sm"
              iconLeft="reload"
              onClick={refresh}
              disabled={savingId !== null || state.status === 'loading'}
            >
              Làm mới
            </Button>
          </div>
        }
      />

      <CardBody>
        <div className="dev-tasks">
          {notice && (
            <div className={`ui-alert ${notice.error ? 'ui-alert--error' : 'ui-alert--success'}`} role={notice.error ? 'alert' : 'status'}>
              <span>{notice.text}</span>
            </div>
          )}

          {state.status === 'loading' && <HrReadStatus status="loading" message="Đang tải công việc…" />}
          {state.status === 'error' && (
            <HrReadStatus status="error" message="Chưa tải được công việc." retry={retry} />
          )}

          {state.status === 'ready' && (() => {
            const todayIso = vietnamTodayIso()
            const statusRank: Record<TaskStatus, number> = { BLOCKED: 0, IN_PROGRESS: 1, TODO: 2, DONE: 3 }
            const hasFilter = query.trim() !== '' || statusFilter !== 'ALL'
            const filteredItems = compact
              ? state.data.items.slice(0, 5)
              : state.data.items
                  .filter(item => (statusFilter === 'ALL' ? true : item.status === statusFilter))
                  .filter(item =>
                    query.trim()
                      ? [item.title, item.projectName, item.sprintName].some(txt =>
                          matchesVietnameseText(txt, query),
                        )
                      : true,
                  )
                  .slice()
                  .sort((a, b) => {
                    if (sortBy === 'due-asc') {
                      if (!a.dueDate && !b.dueDate) return 0
                      if (!a.dueDate) return 1
                      if (!b.dueDate) return -1
                      return a.dueDate.localeCompare(b.dueDate)
                    }
                    if (sortBy === 'status') return statusRank[a.status] - statusRank[b.status]
                    return 0
                  })
            const countLabel = formatDevTasksCountLabel({
              offset,
              pageItemCount: state.data.items.length,
              filteredCount: filteredItems.length,
              totalCount: state.data.counts.total,
              hasMore: state.data.hasMore,
              hasFilter,
            })
            return (
              <>
                <div className="dev-kpi-row" aria-label="Tổng số Task được giao cho tôi">
                  <KpiCard label="Tổng số" value={state.data.counts.total} icon="tasks" tone="primary" />
                  <KpiCard label="Chưa làm" value={state.data.counts.todo} icon="clock" />
                  <KpiCard label="Đang làm" value={state.data.counts.inProgress} icon="play" tone="info" />
                  <KpiCard
                    label="Bị chặn"
                    value={state.data.counts.blocked}
                    icon="alert"
                    tone={state.data.counts.blocked > 0 ? 'warning' : 'neutral'}
                  />
                  <KpiCard label="Hoàn thành" value={state.data.counts.done} icon="check" tone="success" />
                </div>

                {!compact && state.data.items.length > 0 && (
                  <div className="sprint-toolbar__filters" style={{ marginTop: 4 }}>
                    <SearchInput
                      value={query}
                      onChangeValue={setQuery}
                      placeholder="Tìm theo tên việc, dự án, sprint…"
                      ariaLabel="Tìm công việc của tôi"
                      className="sprint-search-input"
                    />
                    <Select
                      aria-label="Lọc theo trạng thái"
                      value={statusFilter}
                      onChange={e => setStatusFilter(e.target.value as 'ALL' | TaskStatus)}
                      style={{ width: 156 }}
                    >
                      <option value="ALL">Mọi trạng thái</option>
                      {kanbanOrder.map(s => (
                        <option key={s} value={s}>
                          {labels[s]}
                        </option>
                      ))}
                    </Select>
                    <Select
                      aria-label="Sắp xếp công việc"
                      value={sortBy}
                      onChange={e => setSortBy(e.target.value as typeof sortBy)}
                      style={{ width: 168 }}
                    >
                      <option value="default">Thứ tự mặc định</option>
                      <option value="due-asc">Hạn sớm nhất</option>
                      <option value="status">Ưu tiên trạng thái</option>
                    </Select>
                    <Badge tone="neutral">{countLabel}</Badge>
                    {(hasFilter || sortBy !== 'default') && (
                      <Button
                        variant="ghost"
                        size="sm"
                        iconLeft="x"
                        onClick={() => {
                          setQuery('')
                          setStatusFilter('ALL')
                          setSortBy('default')
                        }}
                      >
                        Xóa lọc
                      </Button>
                    )}
                  </div>
                )}

                {!state.data.items.length ? (
                  <EmptyState
                    icon="tasks"
                    title="Chưa có công việc được giao"
                    description="Khi PM phân công công việc trong Sprint hiện hành cho bạn, danh sách công việc sẽ hiển thị tại đây."
                  />
                ) : !filteredItems.length ? (
                  <EmptyState
                    icon="search"
                    title="Không có công việc khớp bộ lọc"
                    action={
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          setQuery('')
                          setStatusFilter('ALL')
                          setSortBy('default')
                        }}
                      >
                        Xóa bộ lọc
                      </Button>
                    }
                  />
                ) : viewMode === 'kanban' && !compact ? (
                  <div className="kanban-board">
                    {kanbanOrder.map(status => {
                      const colTasks = filteredItems.filter(t => t.status === status)
                      return (
                        <section
                          key={status}
                          className="kanban-column"
                          data-status={status}
                          aria-label={labels[status]}
                        >
                          <header className="kanban-column__header">
                            <StatusBadge tone={statusTone[status]} label={labels[status]} />
                            <span className="kanban-column__count tabular-nums">{colTasks.length}</span>
                          </header>
                          <div className="kanban-column__cards">
                            {colTasks.length === 0 ? (
                              <p className="kanban-column__empty">Không có công việc</p>
                            ) : (
                              colTasks.map(task => {
                                const urgency = taskDeadlineBadge(task.dueDate, task.status, todayIso)
                                return (
                                  <article
                                    key={task.id}
                                    className="kanban-card"
                                    data-status={task.status}
                                    style={{ cursor: 'default' }}
                                  >
                                    <strong style={{ color: 'var(--color-text-primary)', fontSize: 'var(--text-base)' }}>
                                      {task.title}
                                    </strong>
                                    <p className="muted" style={{ fontSize: 12 }}>
                                      {task.projectName} · {task.sprintName}
                                    </p>
                                    <div className="kanban-card__meta">
                                      <span>
                                        <Icon name="calendar" size={13} />{' '}
                                        {task.dueDate ? formatCalendarDate(task.dueDate) : 'Chưa đặt hạn'}
                                      </span>
                                      {urgency && <StatusBadge tone={urgency.tone} label={urgency.label} />}
                                    </div>
                                    {transitions[task.status].length > 0 && (
                                      <div className="kanban-card__footer">
                                        <div className="action-group" aria-label={`Cập nhật ${task.title}`}>
                                          {transitions[task.status].map(next => (
                                            <Button
                                              key={next}
                                              variant="secondary"
                                              size="sm"
                                              disabled={savingId !== null}
                                              onClick={() => void update(task, next)}
                                            >
                                              {labels[next]}
                                            </Button>
                                          ))}
                                        </div>
                                      </div>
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
                ) : (
                  <ul className="dev-tasks__list">
                    {filteredItems.map(task => {
                      const urgency = taskDeadlineBadge(task.dueDate, task.status, todayIso)
                      return (
                        <li key={task.id} className="dev-task-card" data-status={task.status}>
                          <div className="dev-task-card__main">
                            <div className="action-group">
                              <StatusBadge tone={statusTone[task.status]} label={labels[task.status]} />
                              {urgency && <StatusBadge tone={urgency.tone} label={urgency.label} />}
                              <h3>{task.title}</h3>
                            </div>
                            <p className="muted">
                              {task.projectName} · {task.sprintName} · Hạn:{' '}
                              {task.dueDate ? (
                                <time dateTime={task.dueDate}>{formatCalendarDate(task.dueDate)}</time>
                              ) : (
                                'chưa đặt'
                              )}
                            </p>
                          </div>

                          <div className="action-group" aria-label={`Cập nhật ${task.title}`}>
                            {transitions[task.status].map(status => (
                              <Button
                                key={status}
                                variant="secondary"
                                size="sm"
                                disabled={savingId !== null}
                                loading={savingId === task.id}
                                onClick={() => void update(task, status)}
                              >
                                {labels[status]}
                              </Button>
                            ))}
                            {savingId === task.id && (
                              <span className="muted" role="status">
                                Đang lưu…
                              </span>
                            )}
                          </div>
                        </li>
                      )
                    })}
                  </ul>
                )}

                {!compact && (offset > 0 || state.data.hasMore) && (
                  <div className="action-group" style={{ justifyContent: 'flex-end' }}>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => setOffset(offset - 20)}
                      disabled={offset === 0 || savingId !== null}
                    >
                      Trang trước
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => setOffset(offset + 20)}
                      disabled={!state.data.hasMore || savingId !== null}
                    >
                      Trang sau
                    </Button>
                  </div>
                )}
              </>
            )
          })()}
        </div>
      </CardBody>
    </Card>
  )
}
