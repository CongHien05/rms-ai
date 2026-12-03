import assert from 'node:assert/strict'
import { test } from 'node:test'
import { subtractCommitted } from '../src/projects/optimizationDraft.ts'

const link = { projectId: 'project', employeeId: 'employee', skillId: 'x', weekStart: '2026-12-07' }
const demand = [{ skillId: 'x', hours: '1' }, { skillId: 'y', hours: '2' }]

test('subtracts an exact committed amount without rounding', () => {
  assert.deepEqual(subtractCommitted(demand, link.weekStart, link, { ...link, hoursExact: '1e-17' }),
    [{ skillId: 'x', hours: '0.99999999999999999' }, demand[1]])
})

test('ignores unlinked scopes and removes completed demand', () => {
  assert.equal(subtractCommitted(demand, link.weekStart, link, { ...link, employeeId: 'other', hoursExact: '1e0' }), demand)
  assert.deepEqual(subtractCommitted(demand, link.weekStart, link, { ...link, hoursExact: '1e0' }), [demand[1]])
})
