import { exactHoursInput } from '../layout/exactHours.ts'

function record(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value)
}

export function isWeekStart(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value < '1000-01-01') return false
  const day = new Date(`${value}T00:00:00Z`)
  return day.getUTCDay() === 1 && day.toISOString().slice(0, 10) === value
}

function exact(value: unknown): value is string {
  return typeof value === 'string' && !!exactHoursInput(value)
}

function decodeCapacity(value: unknown) {
  if (!record(value)) throw new Error('Quỹ giờ không đúng định dạng.')
  const { weekStart, declaredHoursExact, allocatedHoursExact, remainingHoursExact, status } = value
  if (!isWeekStart(weekStart) || !exact(allocatedHoursExact) || allocatedHoursExact.startsWith('-') ||
    !(declaredHoursExact === null || exact(declaredHoursExact)) ||
    !(remainingHoursExact === null || exact(remainingHoursExact)) ||
    !(status === 'MISSING' || status === 'AVAILABLE' || status === 'EXHAUSTED' || status === 'OVER_ALLOCATED') ||
    (status === 'MISSING' ? declaredHoursExact !== null || remainingHoursExact !== null : declaredHoursExact === null || remainingHoursExact === null)) {
    throw new Error('Quỹ giờ không đúng định dạng.')
  }
  return { weekStart, declaredHoursExact, allocatedHoursExact, remainingHoursExact, status }
}

export function decodeDevAllocations(value: unknown) {
  if (!record(value) || !Array.isArray(value.items) || typeof value.hasMore !== 'boolean') {
    throw new Error('Phân bổ cá nhân không đúng định dạng.')
  }
  const capacity = decodeCapacity(value.capacity)
  const items = value.items.map((row: unknown) => {
    if (!record(row)) throw new Error('Phân bổ cá nhân không đúng định dạng.')
    const { projectName, skillName, weekStart, hoursExact } = row
    if (typeof projectName !== 'string' || typeof skillName !== 'string' || weekStart !== capacity.weekStart ||
      !exact(hoursExact) || hoursExact === '0' || hoursExact.startsWith('-')) {
      throw new Error('Phân bổ cá nhân không đúng định dạng.')
    }
    return { projectName, skillName, weekStart, hoursExact }
  })
  return { capacity, items, hasMore: value.hasMore }
}
