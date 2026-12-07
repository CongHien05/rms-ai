import { useEffect, useState } from 'react'
import { apiFetch } from '../auth/session'
import {
  Button,
  Card,
  CardBody,
  CardHeader,
  EmptyState,
  ErrorState,
  Icon,
  Skeleton,
  StatusBadge,
} from '../components/ui'
import { displayExactHours } from '../layout/exactHours'
import { formatCalendarDate } from '../layout/formatCalendarDate'
import { isAllocation, type Allocation } from './allocationRequest'

type Entry = {
  id: string
  decisionId: string
  outcome: 'APPLIED' | 'FAILED'
  code: string | null
  occurredAt: string
  decidedByAccountId: string
  actorAccountId: string
  allocation: Allocation | null
}
type Page = { items: Entry[]; hasMore: boolean }
const pageSize = 20
const dateTime = new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short' })

function isEntry(value: unknown, projectId: string): value is Entry {
  if (!value || typeof value !== 'object') return false
  const row = value as Record<string, unknown>
  return (
    typeof row.id === 'string' &&
    typeof row.decisionId === 'string' &&
    typeof row.occurredAt === 'string' &&
    Number.isFinite(Date.parse(row.occurredAt)) &&
    typeof row.decidedByAccountId === 'string' &&
    typeof row.actorAccountId === 'string' &&
    ((row.outcome === 'APPLIED' &&
      row.code === null &&
      isAllocation(row.allocation, projectId, row.decisionId)) ||
      (row.outcome === 'FAILED' && typeof row.code === 'string' && row.allocation === null))
  )
}

export function ProjectAllocationHistory({ projectId }: { projectId: string }) {
  const [offset, setOffset] = useState(0)
  const [revision, setRevision] = useState(0)
  const [skillNames, setSkillNames] = useState<Record<string, string>>({})
  const [page, setPage] = useState<Page | 'error' | null>(null)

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
    const controller = new AbortController()
    const timer = setTimeout(() => {
      controller.abort()
      setPage('error')
    }, 10_000)
    async function load() {
      try {
        const response = await apiFetch(
          `/api/projects/${projectId}/allocation-results?limit=${pageSize}&offset=${offset}`,
          { signal: controller.signal },
        )
        if (!response.ok) throw new Error('Không tải được lịch sử áp dụng.')
        const data = await response.json()
        if (
          !Array.isArray(data?.items) ||
          !data.items.every((item: unknown) => isEntry(item, projectId)) ||
          typeof data.hasMore !== 'boolean'
        ) {
          throw new Error('Lịch sử áp dụng không hợp lệ.')
        }
        if (!controller.signal.aborted) setPage(data)
      } catch {
        if (!controller.signal.aborted) setPage('error')
      } finally {
        clearTimeout(timer)
      }
    }
    void load()
    return () => {
      controller.abort()
      clearTimeout(timer)
    }
  }, [projectId, offset, revision])

  return (
    <Card ariaLabel="Lịch sử áp dụng phân bổ">
      <CardHeader
        title="Lịch sử áp dụng phân bổ (Apply)"
        subtitle="Biên nhận các lượt ghi nhận phân bổ thực tế vào quỹ giờ tuần của nhân sự."
      />
      <CardBody>
        {!page && (
          <div className="ui-skeleton-grid" role="status" aria-label="Đang tải lịch sử áp dụng">
            <Skeleton height={48} />
          </div>
        )}

        {page === 'error' && (
          <ErrorState
            message="Không tải được lịch sử áp dụng."
            onRetry={() => {
              setPage(null)
              setRevision(value => value + 1)
            }}
          />
        )}

        {page && page !== 'error' && (
          <>
            {page.items.length === 0 ? (
              <EmptyState
                icon="check"
                title={offset === 0 ? 'Chưa có phân bổ nào được áp dụng' : 'Trang này không có kết quả áp dụng'}
                description="Khi PM xác nhận Áp dụng phân bổ từ một quyết định ACCEPT, biên nhận kết quả sẽ hiển thị tại đây."
              />
            ) : (
              <ul className="timeline-list">
                {page.items.map(item => (
                  <li
                    key={item.id}
                    className="timeline-item"
                    data-status={item.allocation ? 'success' : 'warning'}
                  >
                    <details>
                      <summary className="timeline-item__summary">
                        <div className="action-group">
                          <StatusBadge
                            tone={item.allocation ? 'success' : 'warning'}
                            label={
                              item.allocation
                                ? `Đã áp dụng ${displayExactHours(item.allocation.hoursExact)} giờ`
                                : 'Áp dụng thất bại'
                            }
                          />
                          {item.allocation && (
                            <span>
                              {skillNames[item.allocation.skillId] ?? 'Kỹ năng'} · Tuần{' '}
                              {formatCalendarDate(item.allocation.weekStart)}
                            </span>
                          )}
                        </div>
                        <div className="timeline-item__meta">
                          <time className="muted tabular-nums" dateTime={item.occurredAt}>
                            {dateTime.format(new Date(item.occurredAt))}
                          </time>
                          <Icon name="chevron" size={14} className="timeline-item__chevron" />
                        </div>
                      </summary>

                      <div className="timeline-item__detail">
                        <dl className="risk-meta-grid">
                          <div className="risk-meta-item">
                            <dt>Mã quyết định</dt>
                            <dd className="mono-id">{item.decisionId}</dd>
                          </div>
                          <div className="risk-meta-item">
                            <dt>PM quyết định</dt>
                            <dd className="mono-id">{item.decidedByAccountId}</dd>
                          </div>
                          <div className="risk-meta-item">
                            <dt>PM thực hiện</dt>
                            <dd className="mono-id">{item.actorAccountId}</dd>
                          </div>
                          {item.code && (
                            <div className="risk-meta-item">
                              <dt>Mã lỗi</dt>
                              <dd className="mono-id">{item.code}</dd>
                            </div>
                          )}
                        </dl>
                      </div>
                    </details>
                  </li>
                ))}
              </ul>
            )}

            {(offset > 0 || page.hasMore) && (
              <div className="action-group" style={{ marginTop: 14, justifyContent: 'flex-end' }}>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={offset === 0}
                  onClick={() => {
                    setPage(null)
                    setOffset(value => value - pageSize)
                  }}
                >
                  Trang trước
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={!page.hasMore}
                  onClick={() => {
                    setPage(null)
                    setOffset(value => value + pageSize)
                  }}
                >
                  Trang sau
                </Button>
              </div>
            )}
          </>
        )}
      </CardBody>
    </Card>
  )
}
