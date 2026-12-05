import { isWeekStart } from '../dev-workspace/dev-allocations.ts'

const statuses = ['MISSING', 'AVAILABLE', 'EXHAUSTED', 'OVER_ALLOCATED'] as const
const metrics = ['declaredHours', 'allocatedHours', 'allocatedWithDeclarationHours', 'allocatedWithoutDeclarationHours', 'remainingOnDeclarationsHours'] as const

function record(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value)
}

function fixed(value: unknown, signed = false): value is string {
  if (typeof value !== 'string' || value.length > 1024) return false
  const match = /^-?(?:0|[1-9]\d*)(?:\.\d*[1-9])?$/.exec(value)
  return match?.[0] === value && value !== '-0' && (signed || !value.startsWith('-'))
}

function addDays(week: string, days: number) {
  const date = new Date(`${week}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

function decodeWeek(value: unknown) {
  if (!record(value)) throw new Error('Invalid Resource Planning week')
  const { weekStart, weekEnd, utilization, utilizationPercent, employeeCount } = value
  if (!isWeekStart(weekStart) || weekEnd !== addDays(weekStart, 6) || typeof value.editable !== 'boolean' ||
      typeof employeeCount !== 'number' || !Number.isSafeInteger(employeeCount) || employeeCount < 0 ||
      !record(value.countsByStatus) || !record(utilization) || utilization.scope !== 'DECLARED_EMPLOYEES') {
    throw new Error('Invalid Resource Planning week')
  }
  const countsByStatus = {} as Record<typeof statuses[number], number>
  for (const status of statuses) {
    const count = value.countsByStatus[status]
    if (typeof count !== 'number' || !Number.isSafeInteger(count) || count < 0) throw new Error('Invalid capacity count')
    countsByStatus[status] = count
  }
  const totals = {} as Record<typeof metrics[number], string>
  for (const key of metrics) {
    const hours = value[key]
    if (!fixed(hours, key === 'remainingOnDeclarationsHours')) throw new Error('Invalid aggregate hours')
    totals[key] = hours
  }
  if (Object.values(countsByStatus).reduce((sum, count) => sum + count, 0) !== employeeCount ||
      utilization.numeratorHours !== totals.allocatedWithDeclarationHours || utilization.denominatorHours !== totals.declaredHours ||
      (totals.declaredHours === '0' ? utilizationPercent !== null : !fixed(utilizationPercent) || (utilizationPercent.split('.')[1]?.length ?? 0) > 2)) {
    throw new Error('Invalid aggregate utilization')
  }
  return { weekStart, weekEnd, countsByStatus, ...totals, utilizationPercent: utilizationPercent as string | null,
    utilization: { numeratorHours: totals.allocatedWithDeclarationHours, denominatorHours: totals.declaredHours } }
}

export function decodeResourcePlanningSummary(value: unknown) {
  if (!record(value) || !isWeekStart(value.currentWeekStart) || value.lastEditableWeekStart !== addDays(value.currentWeekStart, 21) ||
      typeof value.asOf !== 'string' || !Number.isFinite(Date.parse(value.asOf)) || !Array.isArray(value.weeks) || value.weeks.length !== 4) {
    throw new Error('Invalid Resource Planning summary')
  }
  const weeks = value.weeks.map(decodeWeek)
  if (weeks[0].weekStart !== value.currentWeekStart || weeks.some((week, index) => week.weekStart !== addDays(weeks[0].weekStart, index * 7))) {
    throw new Error('Invalid Resource Planning window')
  }
  return { currentWeekStart: value.currentWeekStart, weeks }
}
