import { useEffect, useState } from 'react'
import { apiFetch } from '../auth/session'
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  EmptyState,
  ErrorState,
  Icon,
  Select,
  Skeleton,
  StatusBadge,
} from '../components/ui'
import { formatCalendarDate } from '../layout/formatCalendarDate'
import { isDecisionRecord, type DecisionRecord } from './decisionRequest'
import { displayExactHours } from '../layout/exactHours'
import { ProjectAllocationControls } from './ProjectAllocationControls'
import type { Allocation } from './allocationRequest'

const pageSize = 20
const dateTime = new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short' })
const hours = new Intl.NumberFormat('vi-VN', { maximumSignificantDigits: 17 })

type State = { status: 'loading' | 'error' } | { status: 'ready'; items: DecisionRecord[]; hasMore: boolean }

export function ProjectDecisionHistory({
  projectId,
  onApplied,
}: {
  projectId: string
  onApplied: (allocation: Allocation) => void
}) {
  const [page, setPage] = useState(0)
  const [attempt, setAttempt] = useState(0)
  const [decisionFilter, setDecisionFilter] = useState<'ALL' | 'ACCEPT' | 'REJECT'>('ALL')
  const [skillNames, setSkillNames] = useState<Record<string, string>>({})
  const [state, setState] = useState<State>({ status: 'loading' })

  useEffect(() => {
    const controller = new AbortController()
    apiFetch('/api/skills', { signal: controller.signal })
      .then(res => (res.ok ? res.json() : null))
      .then((rows: { id: string; name: string }[] | null) => {
        if (Array.isArray(rows) && !controller.signal.aborted) {
          setSkillNames(Object.fromEntries(rows.map(r => [r.id, r.name])))
        }
      })
      .catch(() => {})
    return () => controller.abort()
  }, [])

  useEffect(() => {
    const request = new AbortController()
    const timeout = setTimeout(() => {
      request.abort()
      setState({ status: 'error' })
    }, 10_000)
    async function load() {
      try {
        const response = await apiFetch(
          `/api/projects/${projectId}/decisions?limit=${pageSize}&offset=${page * pageSize}`,
          { signal: request.signal },
        )
        if (!response.ok) throw new Error('Chưa tải được quyết định.')
        const { items, hasMore } = await response.json()
        if (
          !Array.isArray(items) ||
          !items.every(item => isDecisionRecord(item, projectId)) ||
          typeof hasMore !== 'boolean'
        ) {
          throw new Error('Lịch sử không hợp lệ.')
        }
        if (!request.signal.aborted) setState({ status: 'ready', items, hasMore })
      } catch {
        if (!request.signal.aborted) setState({ status: 'error' })
      } finally {
        clearTimeout(timeout)
      }
    }
    void load()
    return () => {
      request.abort()
      clearTimeout(timeout)
    }
  }, [projectId, page, attempt])

  function move(next: number) {
    setState({ status: 'loading' })
    setPage(next)
  }

  return (
    <Card ariaLabel="Lịch sử quyết định">
      <CardHeader
        title="Lịch sử quyết định của PM"
        subtitle="Danh sách quyết định ACCEPT / REJECT từ các lượt mô phỏng What-if. Quyết định ACCEPT có thể áp dụng thành phân bổ."
      />
      <CardBody>
        {state.status === 'loading' && (
          <div className="ui-skeleton-grid" role="status" aria-label="Đang tải quyết định">
            <Skeleton height={48} />
            <Skeleton height={48} />
          </div>
        )}

        {state.status === 'error' && (
          <ErrorState
            message="Chưa tải được lịch sử quyết định."
            retryLabel="Thử lại lịch sử"
            onRetry={() => {
              setState({ status: 'loading' })
              setAttempt(value => value + 1)
            }}
          />
        )}

        {state.status === 'ready' && (() => {
          const isPaginated = page > 0 || state.hasMore
          const visibleItems = state.items.filter(item =>
            decisionFilter === 'ALL' ? true : item.decision === decisionFilter,
          )
          return (
            <>
              {state.items.length > 0 && (
                <div className="action-group" style={{ justifyContent: 'space-between', marginBottom: 12 }}>
                  <div className="action-group">
                    <Select
                      aria-label="Lọc quyết định trên trang"
                      value={decisionFilter}
                      onChange={e => setDecisionFilter(e.target.value as 'ALL' | 'ACCEPT' | 'REJECT')}
                      style={{ width: 175 }}
                    >
                      <option value="ALL">Mọi quyết định</option>
                      <option value="ACCEPT">Chấp nhận (ACCEPT)</option>
                      <option value="REJECT">Từ chối (REJECT)</option>
                    </Select>
                    <Badge tone="neutral">
                      {isPaginated
                        ? decisionFilter === 'ALL'
                          ? `Trang ${page + 1}: ${state.items.length} quyết định`
                          : `Khớp ${visibleItems.length} quyết định trên trang ${page + 1}`
                        : decisionFilter === 'ALL'
                          ? `${state.items.length} quyết định`
                          : `Khớp ${visibleItems.length} / ${state.items.length} quyết định`}
                    </Badge>
                  </div>
                </div>
              )}

              {state.items.length === 0 ? (
                <EmptyState
                  icon="history"
                  title={page === 0 ? 'Chưa có quyết định nào được lưu' : 'Trang này không có quyết định'}
                  description="Sau khi chạy mô phỏng What-if ở tab Nguồn lực hoặc What-if, các quyết định ACCEPT / REJECT sẽ xuất hiện tại đây."
                />
              ) : visibleItems.length === 0 ? (
                <EmptyState
                  icon="search"
                  title="Không có quyết định khớp bộ lọc trên trang này"
                  action={
                    <Button variant="secondary" size="sm" onClick={() => setDecisionFilter('ALL')}>
                      Hiển thị lại trang này
                    </Button>
                  }
                />
              ) : (
                <ul className="timeline-list">
                  {visibleItems.map(item => (
                    <li
                      key={item.id}
                      className="timeline-item"
                      data-status={item.decision === 'ACCEPT' ? 'success' : 'neutral'}
                    >
                      <details>
                        <summary className="timeline-item__summary">
                          <div className="action-group">
                            <StatusBadge
                              tone={item.decision === 'ACCEPT' ? 'success' : 'neutral'}
                              label={item.decision === 'ACCEPT' ? 'Chấp nhận (ACCEPT)' : 'Từ chối (REJECT)'}
                            />
                            {item.decision === 'ACCEPT' && item.allocationState === 'APPLIED' && (
                              <StatusBadge tone="primary" label="Đã áp dụng (APPLIED)" />
                            )}
                            {item.decision === 'ACCEPT' && item.allocationState === 'ACCEPTED' && (
                              <Badge tone="warning">Chưa áp dụng</Badge>
                            )}
                            <span className="tabular-nums">
                              <strong>
                                {item.snapshotExact
                                  ? displayExactHours(item.snapshotExact.supportHoursExact)
                                  : hours.format(item.snapshot.supportHours)}{' '}
                                giờ
                              </strong>{' '}
                              · {skillNames[item.snapshot.skillId] ?? 'Kỹ năng'} · Tuần{' '}
                              {formatCalendarDate(item.snapshot.weekStart)}
                            </span>
                          </div>
                          <div className="timeline-item__meta">
                            <time className="muted tabular-nums" dateTime={item.decidedAt}>
                              {dateTime.format(new Date(item.decidedAt))}
                            </time>
                            <Icon name="chevron" size={14} className="timeline-item__chevron" />
                          </div>
                        </summary>

                        <div className="timeline-item__detail">
                          <dl className="risk-meta-grid">
                            <div className="risk-meta-item">
                              <dt>PM quyết định</dt>
                              <dd className="mono-id">{item.pmAccountId}</dd>
                            </div>
                            <div className="risk-meta-item">
                              <dt>Lượt mô phỏng</dt>
                              <dd className="mono-id">{item.simulationId}</dd>
                            </div>
                            <div className="risk-meta-item">
                              <dt>Nhân sự (ID)</dt>
                              <dd className="mono-id">{item.snapshot.employeeId}</dd>
                            </div>
                            <div className="risk-meta-item">
                              <dt>Kỹ năng</dt>
                              <dd>
                                <strong>{skillNames[item.snapshot.skillId] ?? item.snapshot.skillId}</strong>
                              </dd>
                            </div>
                            <div className="risk-meta-item">
                              <dt>Giờ cần &amp; giờ trống lúc mô phỏng</dt>
                              <dd className="tabular-nums">
                                {hours.format(item.snapshot.requiredHours)} giờ cần ·{' '}
                                {item.snapshotExact
                                  ? displayExactHours(item.snapshotExact.availableHoursExact)
                                  : hours.format(item.snapshot.availableHours)}{' '}
                                giờ trống
                              </dd>
                            </div>
                            <div className="risk-meta-item">
                              <dt>Tác động giả định</dt>
                              <dd className="tabular-nums">
                                Hỗ trợ{' '}
                                {item.snapshotExact
                                  ? displayExactHours(item.snapshotExact.supportHoursExact)
                                  : hours.format(item.expectedImpact.hypotheticalSupportHours)}{' '}
                                giờ · Thiếu còn{' '}
                                {item.expectedImpactExact
                                  ? displayExactHours(item.expectedImpactExact.remainingRequiredHours)
                                  : hours.format(item.expectedImpact.remainingRequiredHours)}{' '}
                                giờ
                              </dd>
                            </div>
                          </dl>

                          {item.decision === 'ACCEPT' &&
                            (item.allocationState === 'ACCEPTED' || item.allocationState === 'APPLIED' ? (
                              <ProjectAllocationControls
                                projectId={projectId}
                                decisionId={item.id}
                                applied={item.allocationState === 'APPLIED'}
                                onApplied={onApplied}
                              />
                            ) : (
                              <p className="muted">Hãy mô phỏng và chấp nhận lượt mới để áp dụng.</p>
                            ))}
                        </div>
                      </details>
                    </li>
                  ))}
                </ul>
              )}

              {(page > 0 || state.hasMore) && (
                <div className="action-group" style={{ marginTop: 14, justifyContent: 'flex-end' }}>
                  <Button variant="secondary" size="sm" onClick={() => move(page - 1)} disabled={page === 0}>
                    Trang trước
                  </Button>
                  <Button variant="secondary" size="sm" onClick={() => move(page + 1)} disabled={!state.hasMore}>
                    Trang sau
                  </Button>
                </div>
              )}
            </>
          )
        })()}
      </CardBody>
    </Card>
  )
}
