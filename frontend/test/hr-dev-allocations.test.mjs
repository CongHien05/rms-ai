import assert from 'node:assert/strict'
import { test } from 'node:test'
import { parseAvailabilityInput } from '../src/hr-workspace/availability-input.ts'
import { decodeDevAllocations } from '../src/dev-workspace/dev-allocations.ts'

test('keeps zero and converts decimal input to exact hours within the declaration bounds', () => {
  assert.equal(parseAvailabilityInput('0,00'), '0')
  assert.equal(parseAvailabilityInput('16,50'), '165e-1')
  assert.equal(parseAvailabilityInput('168'), '168e0')
  for (const input of ['', '-1', 'NaN', '0.001', '168.01', '1e1', '1,2.3']) {
    assert.equal(parseAvailabilityInput(input), undefined, input)
  }
})

test('keeps legacy allocations even when the selected week has no declaration', () => {
  const response = {
    capacity: { weekStart: '2026-11-30', declaredHoursExact: null, allocatedHoursExact: '301e-3', remainingHoursExact: null, status: 'MISSING' },
    items: [{ projectName: 'A', skillName: 'B', weekStart: '2026-11-30', hoursExact: '301e-3' }],
    hasMore: false,
  }
  assert.deepEqual(decodeDevAllocations(response), response)
  assert.throws(() => decodeDevAllocations({ ...response, items: [{ ...response.items[0], weekStart: '2026-11-23' }] }))
  assert.throws(() => decodeDevAllocations({ ...response, items: [{ ...response.items[0], hoursExact: '-3e-1' }] }))
})
