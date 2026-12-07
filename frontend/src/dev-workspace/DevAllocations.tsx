import { useState } from 'react'
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  DataTable,
  EmptyState,
  KpiCard,
  ProgressBar,
  StatusBadge,
} from '../components/ui'
import { HrReadStatus } from '../hr-workspace/HrReadStatus'
import { useHrData } from '../hr-workspace/useHrData'
import { displayExactHours } from '../layout/exactHours'
import { formatCalendarDate } from '../layout/formatCalendarDate'
import { WeekSelectorBar } from '../projects/WeekSelectorBar'
import { decodeDevAllocations, isWeekStart } from './dev-allocations'
import './dev-allocations.css'

const pageSize = 20

export function DevAllocations({
  overview = false,
  onOpenFull,
}: {
  overview?: boolean
  onOpenFull?: () => void
}) {
  const [week, setWeek] = useState('')
  const [draft, setDraft] = useState('')
  const [offset, setOffset] = useState(0)
  const query = new URLSearchParams({ limit: String(pageSize), offset: String(offset) })
  if (week) query.set('weekStart', week)
  const { state, retry } = useHrData(`/api/auth/me/allocations?${query}`, decodeDevAllocations)
  const invalid = draft !== '' && !isWeekStart(draft)

  function applyWeek(nextWeek: string) {
    setDraft(nextWeek)
    if (nextWeek && !isWeekStart(nextWeek)) return
    if (week === nextWeek && offset === 0) retry()
    setWeek(nextWeek)
    setOffset(0)
  }

  return (
    <div className="dev-allocations" aria-label="Quỹ giờ và phân bổ cá nhân">
      {!overview && (
        <Card>
          <CardBody>
            <div style={{ display: 'grid', gap: 12 }}>
              <WeekSelectorBar
                value={draft || (state.status === 'ready' ? state.data.capacity.weekStart : '')}
                onChange={applyWeek}
                allowAnyMonday
                label="Hoặc nhập thứ Hai bất kỳ"
              />
              {invalid && (
                <p className="field-error" role="status">
                  Chọn một ngày thứ Hai hợp lệ.
                </p>
              )}
            </div>
          </CardBody>
        </Card>
      )}

      {state.status === 'loading' && (
        <HrReadStatus status="loading" message="Đang tải quỹ giờ và phân bổ…" />
      )}
      {state.status === 'error' && (
        <HrReadStatus status="error" message="Không tải được quỹ giờ và phân bổ." retry={retry} />
      )}

      {state.status === 'ready' && (
        <>
          <Card>
            <CardHeader
              title="Quỹ giờ cá nhân theo tuần"
              subtitle={`Tuần bắt đầu ${formatCalendarDate(state.data.capacity.weekStart)}`}
              actions={
                <div className="action-group">
                  {state.data.capacity.status === 'MISSING' && (
                    <StatusBadge tone="warning" label="Chưa có khai báo tuần này" />
                  )}
                  {state.data.capacity.status === 'OVER_ALLOCATED' && (
                    <StatusBadge tone="danger" label="Vượt quỹ giờ khai báo" />
                  )}
                  {state.data.capacity.status === 'EXHAUSTED' && (
                    <StatusBadge tone="neutral" label="Đã phân bổ hết quỹ giờ" />
                  )}
                  {state.data.capacity.status === 'AVAILABLE' && (
                    <StatusBadge tone="success" label="Còn giờ khả dụng" />
                  )}
                  {overview && onOpenFull && (
                    <Button variant="quiet" size="sm" iconRight="arrow" onClick={onOpenFull}>
                      Xem phân bổ
                    </Button>
                  )}
                </div>
              }
            />
            <CardBody>
              <div className="dev-capacity-grid">
                <KpiCard
                  label="Khai báo"
                  value={hours(state.data.capacity.declaredHoursExact)}
                  icon="clock"
                />
                <KpiCard
                  label="Đã phân bổ"
                  value={hours(state.data.capacity.allocatedHoursExact)}
                  icon="allocations"
                  tone="primary"
                />
                <KpiCard
                  label="Còn lại"
                  value={hours(state.data.capacity.remainingHoursExact)}
                  meta={
                    state.data.capacity.declaredHoursExact !== null ? (
                      <ProgressBar
                        value={Number(state.data.capacity.allocatedHoursExact)}
                        max={Math.max(1, Number(state.data.capacity.declaredHoursExact))}
                        label="Tỷ lệ quỹ giờ đã phân bổ"
                        tone={
                          state.data.capacity.status === 'OVER_ALLOCATED'
                            ? 'danger'
                            : 'primary'
                        }
                      />
                    ) : undefined
                  }
                  icon="check"
                  tone="success"
                />
              </div>
            </CardBody>
          </Card>

          {!overview && state.data.items.length === 0 && (
            <EmptyState
              icon="allocations"
              title={offset ? 'Trang này không có dữ liệu' : 'Tuần này chưa có phân bổ đã áp dụng'}
              description="Khi PM chấp nhận và áp dụng phương án phân bổ cho bạn trong tuần này, chi tiết sẽ hiển thị tại đây."
            />
          )}

          {!overview && state.data.items.length > 0 && (
            <Card>
              <CardHeader title="Danh sách phân bổ đã áp dụng" />
              <DataTable ariaLabel="Phân bổ cá nhân theo tuần" stickyHeader>
                <thead>
                  <tr>
                    <th scope="col">Dự án</th>
                    <th scope="col">Kỹ năng</th>
                    <th scope="col">Tuần bắt đầu</th>
                    <th scope="col" className="text-right">Số giờ</th>
                  </tr>
                </thead>
                <tbody>
                  {state.data.items.map(({ projectName, skillName, weekStart, hoursExact }, index) => (
                    <tr key={offset + index}>
                      <th scope="row">{projectName}</th>
                      <td>
                        <Badge tone="primary">{skillName}</Badge>
                      </td>
                      <td className="tabular-nums">
                        <time dateTime={weekStart}>{formatCalendarDate(weekStart)}</time>
                      </td>
                      <td className="text-right tabular-nums">
                        <strong>{hours(hoursExact)}</strong>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </DataTable>
            </Card>
          )}

          {!overview && (offset > 0 || state.data.hasMore) && (
            <div className="action-group" style={{ justifyContent: 'flex-end' }} aria-label="Phân trang phân bổ">
              <Button
                variant="secondary"
                size="sm"
                disabled={offset === 0}
                onClick={() => setOffset(offset - pageSize)}
              >
                Trang trước
              </Button>
              <Button
                variant="secondary"
                size="sm"
                disabled={!state.data.hasMore}
                onClick={() => setOffset(offset + pageSize)}
              >
                Trang sau
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  )
}

function hours(value: string | null) {
  return value === null ? '—' : `${displayExactHours(value)} giờ`
}
