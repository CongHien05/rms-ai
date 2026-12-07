import { Button, DatePicker, Field } from '../components/ui'
import { formatCalendarDate } from '../layout/formatCalendarDate'
import { currentWeekStart, lastPlanningWeek } from './projectWeek'

function shiftDays(dateText: string, days: number): string {
  const date = new Date(`${dateText}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

export function WeekSelectorBar({
  value,
  onChange,
  disabled = false,
  allowAnyMonday = false,
  label = 'Tuần bắt đầu (thứ Hai)',
}: {
  value: string
  onChange: (week: string) => void
  disabled?: boolean
  allowAnyMonday?: boolean
  label?: string
}) {
  const w0 = currentWeekStart()
  const planningWeeks = [
    { offset: 0, label: 'Tuần này', week: w0 },
    { offset: 7, label: 'Tuần +1', week: shiftDays(w0, 7) },
    { offset: 14, label: 'Tuần +2', week: shiftDays(w0, 14) },
    { offset: 21, label: 'Tuần +3', week: shiftDays(w0, 21) },
  ]

  return (
    <div className="week-selector-bar">
      <div className="week-selector-chips" role="group" aria-label="Chọn nhanh tuần kế hoạch">
        {planningWeeks.map(item => (
          <Button
            key={item.week}
            variant={value === item.week ? 'primary' : 'secondary'}
            size="sm"
            disabled={disabled}
            aria-pressed={value === item.week}
            onClick={() => onChange(item.week)}
          >
            {item.label} ({formatCalendarDate(item.week)})
          </Button>
        ))}
      </div>
      <div className="week-selector-date">
        <Field label={label} htmlFor={`week-picker-${label.length}`}>
          <DatePicker
            id={`week-picker-${label.length}`}
            min={allowAnyMonday ? '1000-01-01' : w0}
            max={allowAnyMonday ? '9999-12-31' : lastPlanningWeek(w0)}
            disabled={disabled}
            value={value}
            onChange={event => onChange(event.target.value)}
          />
        </Field>
      </div>
    </div>
  )
}
