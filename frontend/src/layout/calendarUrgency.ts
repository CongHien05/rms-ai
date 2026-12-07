import type { TaskStatus } from '../projects/taskProgress'

const vnDateFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Ho_Chi_Minh',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

export function vietnamTodayIso(now: Date = new Date()): string {
  return vnDateFormat.format(now)
}

export type DeadlineUrgency = {
  label: string
  tone: 'danger' | 'warning' | 'neutral'
}

export function taskDeadlineBadge(
  dueDate: string | null,
  status: TaskStatus,
  todayIso: string = vietnamTodayIso(),
): DeadlineUrgency | null {
  if (status === 'DONE') return null
  if (!dueDate) return { label: 'Thiếu hạn', tone: 'neutral' }
  if (dueDate < todayIso) return { label: 'Quá hạn', tone: 'danger' }
  const dueMs = Date.parse(`${dueDate}T00:00:00Z`)
  const todayMs = Date.parse(`${todayIso}T00:00:00Z`)
  const diffDays = Math.round((dueMs - todayMs) / 86_400_000)
  if (diffDays >= 0 && diffDays <= 2) return { label: 'Sắp hạn', tone: 'warning' }
  return null
}
