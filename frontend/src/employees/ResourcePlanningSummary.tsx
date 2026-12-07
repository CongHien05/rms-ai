import { Badge, Button, ProgressBar, Skeleton } from '../components/ui'
import { formatCalendarDate } from '../layout/formatCalendarDate'
import { HrReadStatus } from '../hr-workspace/HrReadStatus'
import { useHrData } from '../hr-workspace/useHrData'
import { decodeResourcePlanningSummary } from './resource-planning-summary'

const display = (value: string) => value.replace('.', ',')

export function ResourcePlanningSummary({
  summary,
  selected,
  onSelect,
  onFilterStatus,
  legacy,
}: {
  summary: ReturnType<typeof useHrData<ReturnType<typeof decodeResourcePlanningSummary>>>
  selected: string
  onSelect: (week: string) => void
  onFilterStatus?: (week: string, status: 'AVAILABLE' | 'MISSING' | 'EXHAUSTED' | 'OVER_ALLOCATED') => void
  legacy: boolean
}) {
  const { state, retry } = summary
  if (legacy) return null
  if (state.status === 'loading') {
    return (
      <div className="resource-planning__weeks" role="status" aria-label="Đang tải tổng hợp bốn tuần">
        {[1, 2, 3, 4].map(item => (
          <div className="ui-card resource-planning__week" key={item}>
            <Skeleton height={18} width="65%" />
            <Skeleton height={48} />
          </div>
        ))}
      </div>
    )
  }
  if (state.status === 'error') {
    return (
      <div className="resource-planning-error">
        <HrReadStatus status="error" message="Không tải được tổng hợp bốn tuần." retry={retry} />
      </div>
    )
  }

  const { currentWeekStart, weeks } = state.data
  const activeWeek = selected || currentWeekStart

  return (
    <section className="resource-planning" aria-label="Tổng hợp nguồn lực bốn tuần">
      <div className="resource-planning__weeks">
        {weeks.map((week, idx) => {
          const isSelected = activeWeek === week.weekStart
          const pctNum = week.utilizationPercent ? Number(week.utilizationPercent) : 0
          const heatLevel = pctNum >= 75 ? 'high' : pctNum >= 30 ? 'balanced' : 'abundant'
          return (
            <article
              className={`ui-card resource-planning__week resource-planning__week--${heatLevel} ${isSelected ? 'resource-planning__week--active' : ''}`}
              key={week.weekStart}
            >
              <div className="resource-planning__week-head">
                <div className="resource-planning__week-eyebrow">
                  <span className="muted" style={{ fontSize: 11, fontWeight: 650 }}>
                    {idx === 0 ? 'TUẦN HIỆN TẠI (W0)' : `TUẦN +${idx} (W+${idx})`}
                  </span>
                  {isSelected && <Badge tone="primary">Đang xem</Badge>}
                </div>
                <h2>
                  {formatCalendarDate(week.weekStart)} – {formatCalendarDate(week.weekEnd)}
                </h2>
              </div>

              <dl className="resource-planning__metrics">
                <div>
                  <dt>Khai báo</dt>
                  <dd>{display(week.declaredHours)} giờ</dd>
                </div>
                <div>
                  <dt>Đã phân bổ</dt>
                  <dd>{display(week.allocatedHours)} giờ</dd>
                </div>
                <div>
                  <dt>Còn lại</dt>
                  <dd>{display(week.remainingOnDeclarationsHours)} giờ</dd>
                </div>
                <div>
                  <dt>Ngoài khai báo</dt>
                  <dd>{display(week.allocatedWithoutDeclarationHours)} giờ</dd>
                </div>
              </dl>

              <div className="resource-planning__util">
                <div className="resource-planning__util-row">
                  <span className="muted">Tỷ lệ sử dụng</span>
                  <strong className="tabular-nums">
                    {week.utilizationPercent === null ? '—' : `${display(week.utilizationPercent)}%`}
                  </strong>
                </div>
                <ProgressBar
                  value={pctNum}
                  max={100}
                  label={`Sử dụng tuần ${formatCalendarDate(week.weekStart)}`}
                  tone={pctNum >= 90 ? 'warning' : 'primary'}
                />
                <span className="muted" style={{ fontSize: 11 }}>
                  ({display(week.utilization.numeratorHours)} / {display(week.utilization.denominatorHours)} giờ có khai báo)
                </span>
              </div>

              <ul className="resource-planning__states" aria-label="Trạng thái quỹ giờ">
                {(
                  [
                    ['AVAILABLE', `${week.countsByStatus.AVAILABLE} còn giờ`, 'success'],
                    ['MISSING', `${week.countsByStatus.MISSING} thiếu`, week.countsByStatus.MISSING > 0 ? 'warning' : 'neutral'],
                    ['EXHAUSTED', `${week.countsByStatus.EXHAUSTED} hết`, 'neutral'],
                    ['OVER_ALLOCATED', `${week.countsByStatus.OVER_ALLOCATED} vượt`, week.countsByStatus.OVER_ALLOCATED > 0 ? 'danger' : 'neutral'],
                  ] as const
                ).map(([stKey, stLabel, stTone]) => (
                  <li key={stKey}>
                    {onFilterStatus ? (
                      <button
                        type="button"
                        className="resource-planning__state-btn"
                        aria-label={`Lọc ${stLabel} tuần ${formatCalendarDate(week.weekStart)}`}
                        onClick={() => onFilterStatus(week.weekStart, stKey)}
                      >
                        <Badge tone={stTone}>{stLabel}</Badge>
                      </button>
                    ) : (
                      <Badge tone={stTone}>{stLabel}</Badge>
                    )}
                  </li>
                ))}
              </ul>

              <Button
                variant={isSelected ? 'primary' : 'secondary'}
                size="sm"
                aria-pressed={isSelected}
                aria-label={`Xem nhân sự tuần ${formatCalendarDate(week.weekStart)}`}
                onClick={() => onSelect(week.weekStart)}
              >
                {isSelected ? 'Đang xem tuần này' : 'Xem nhân sự'}
              </Button>
            </article>
          )
        })}
      </div>
    </section>
  )
}
