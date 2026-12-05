import { formatCalendarDate } from '../layout/formatCalendarDate'
import { HrReadStatus } from '../hr-workspace/HrReadStatus'
import { useHrData } from '../hr-workspace/useHrData'
import { decodeResourcePlanningSummary } from './resource-planning-summary'

const display = (value: string) => value.replace('.', ',')

export function ResourcePlanningSummary({ summary, selected, onSelect, legacy }: {
  summary: ReturnType<typeof useHrData<ReturnType<typeof decodeResourcePlanningSummary>>>
  selected: string
  onSelect: (week: string) => void
  legacy: boolean
}) {
  const { state, retry } = summary
  if (legacy) return null
  if (state.status === 'loading') return <HrReadStatus status="loading" message="Đang tải tổng hợp bốn tuần…" />
  if (state.status === 'error') return <div className="resource-planning-error">
    <HrReadStatus status="error" message="Không tải được tổng hợp bốn tuần." retry={retry} />
  </div>
  const { currentWeekStart, weeks } = state.data
  return <section className="resource-planning" aria-label="Tổng hợp nguồn lực bốn tuần">
    <div className="resource-planning__weeks">
      {weeks.map(week => <article className="panel resource-planning__week" key={week.weekStart}>
        <h2>{formatCalendarDate(week.weekStart)} – {formatCalendarDate(week.weekEnd)}</h2>
        <dl>
          <div><dt>Khai báo</dt><dd>{display(week.declaredHours)} giờ</dd></div>
          <div><dt>Đã phân bổ</dt><dd>{display(week.allocatedHours)} giờ</dd></div>
          <div><dt>Còn lại trên khai báo</dt><dd>{display(week.remainingOnDeclarationsHours)} giờ</dd></div>
          <div><dt>Phân bổ khi thiếu khai báo</dt><dd>{display(week.allocatedWithoutDeclarationHours)} giờ</dd></div>
        </dl>
        <p>Sử dụng trên nhóm có khai báo <strong>{week.utilizationPercent === null ? '—' : `${display(week.utilizationPercent)}%`}</strong>
          <span className="muted"> ({display(week.utilization.numeratorHours)} / {display(week.utilization.denominatorHours)} giờ)</span></p>
        <ul className="resource-planning__states" aria-label="Trạng thái quỹ giờ">
          <li>{week.countsByStatus.AVAILABLE} còn giờ</li><li>{week.countsByStatus.MISSING} thiếu khai báo</li>
          <li>{week.countsByStatus.EXHAUSTED} hết giờ</li><li>{week.countsByStatus.OVER_ALLOCATED} vượt quỹ</li>
        </ul>
        <button type="button" className="button button--secondary button--sm" aria-pressed={(selected || currentWeekStart) === week.weekStart}
          aria-label={`Xem nhân sự tuần ${formatCalendarDate(week.weekStart)}`} onClick={() => onSelect(week.weekStart)}>Xem nhân sự</button>
      </article>)}
    </div>
  </section>
}
