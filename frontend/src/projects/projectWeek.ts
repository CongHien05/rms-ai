const vietnamDateFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Ho_Chi_Minh',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

export function currentWeekStart() {
  const parts = vietnamDateFormat.formatToParts(new Date())
  const part = (type: string) => parts.find(item => item.type === type)?.value
  const monday = new Date(`${part('year')}-${part('month')}-${part('day')}T00:00:00Z`)
  monday.setUTCDate(monday.getUTCDate() - ((monday.getUTCDay() + 6) % 7))
  return monday.toISOString().slice(0, 10)
}

export function lastPlanningWeek(first = currentWeekStart()) {
  const week = new Date(`${first}T00:00:00Z`)
  week.setUTCDate(week.getUTCDate() + 21)
  return week.toISOString().slice(0, 10)
}

export function isPlanningWeek(value: string) {
  const first = currentWeekStart()
  const date = new Date(`${value}T00:00:00Z`)
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && date.getUTCDay() === 1 && date.toISOString().slice(0, 10) === value &&
    value >= first && value <= lastPlanningWeek(first)
}
