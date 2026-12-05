import assert from 'node:assert/strict'
import { test } from 'node:test'
import { decodeResourcePlanningSummary } from '../src/employees/resource-planning-summary.ts'
import { currentWeekStart, isPlanningWeek, lastPlanningWeek } from '../src/projects/projectWeek.ts'

const weeks = ['2026-12-28', '2027-01-04', '2027-01-11', '2027-01-18']
const summary = () => ({
  asOf: '2026-12-27T17:00:00.000Z', currentWeekStart: weeks[0], lastEditableWeekStart: weeks[3],
  weeks: weeks.map((weekStart, index) => {
    const declaredHours = index === 0 ? '35953862697246314' + '0'.repeat(292) : '0'
    return {
      weekStart, weekEnd: ['2027-01-03', '2027-01-10', '2027-01-17', '2027-01-24'][index],
      editable: true, employeeCount: 2, countsByStatus: { AVAILABLE: index === 0 ? 1 : 0, MISSING: index === 0 ? 1 : 2, EXHAUSTED: 0, OVER_ALLOCATED: 0 },
      declaredHours, allocatedHours: '0.301', allocatedWithDeclarationHours: '0', allocatedWithoutDeclarationHours: '0.301',
      remainingOnDeclarationsHours: declaredHours, utilizationPercent: index === 0 ? '0' : null,
      utilization: { numeratorHours: '0', denominatorHours: declaredHours, scope: 'DECLARED_EMPLOYEES' },
    }
  }),
})

test('decodes four exact fixed-point totals across a calendar year', () => {
  const input = summary()
  const decoded = decodeResourcePlanningSummary(input)
  assert.deepEqual(decoded.weeks.map(week => week.weekStart), weeks)
  assert.equal(decoded.weeks[0].declaredHours, input.weeks[0].declaredHours)
  assert.equal(decoded.weeks[1].utilizationPercent, null)
  assert.equal(decoded.weeks[1].allocatedWithoutDeclarationHours, '0.301')
})

test('rejects a mismatched week, noncanonical aggregate, or wrong utilization scope', () => {
  for (const [key, value] of [['weekStart', weeks[0]], ['declaredHours', '1e3'], ['allocatedHours', '0.3010'], ['utilizationPercent', '0']]) {
    const input = summary()
    input.weeks[1][key] = value
    assert.throws(() => decodeResourcePlanningSummary(input))
  }
  const input = summary()
  input.weeks[0].utilization.numeratorHours = '1'
  assert.throws(() => decodeResourcePlanningSummary(input), /utilization/)
})

test('keeps the PM selector inside four Vietnam Mondays', t => {
  t.mock.timers.enable({ apis: ['Date'], now: new Date('2026-12-27T17:00:00Z') })
  assert.equal(currentWeekStart(), weeks[0])
  assert.equal(lastPlanningWeek(), weeks[3])
  for (const week of weeks) assert.equal(isPlanningWeek(week), true)
  for (const day of ['2026-12-21', '2027-01-25', '2026-12-29', '2026-02-30', '']) assert.equal(isPlanningWeek(day), false)
})
