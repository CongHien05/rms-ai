import assert from 'node:assert/strict'
import { test } from 'node:test'
import { keyboardProjectTab, matchesProjectName, projectTabs } from '../src/projects/projectNavigation.ts'
import { requestedPmWorkspace } from '../src/auth/session.ts'
import { displayHoursDelta, displayHoursGap, summarizeHourUnits } from '../src/layout/exactHours.ts'

test('moves through all workspace tabs in visual order and wraps at both ends', () => {
  let selected = 'overview'
  for (const target of projectTabs.slice(1)) {
    selected = keyboardProjectTab(selected, 'ArrowRight')
    assert.equal(selected, target.id)
  }
  assert.equal(keyboardProjectTab(selected, 'ArrowRight'), 'overview')
  assert.equal(keyboardProjectTab('overview', 'ArrowLeft'), 'history')
})

test('Home and End select the first and final tab, while unrelated keys keep native behavior', () => {
  assert.equal(keyboardProjectTab('workflow', 'Home'), 'overview')
  assert.equal(keyboardProjectTab('sprints', 'End'), 'history')
  for (const key of ['Tab', 'Escape', ' ']) assert.equal(keyboardProjectTab('risk', key), undefined)
})

test('filters by existing project names with Vietnamese accents and ignores surrounding spaces', () => {
  assert.equal(matchesProjectName('Điều phối dự án', '  DIEU PHOI  '), true)
  assert.equal(matchesProjectName('Cổng thanh toán', 'thanh toán'), true)
  assert.equal(matchesProjectName('Cổng thanh toán', '   '), true)
  assert.equal(matchesProjectName('Cổng thanh toán', 'thanh long'), false)
})

test('supports vertical Project navigation and restores the Workspace overview route', () => {
  assert.equal(keyboardProjectTab('overview', 'ArrowUp'), 'history')
  assert.equal(keyboardProjectTab('sprints', 'ArrowDown'), 'risk')
  assert.deepEqual(requestedPmWorkspace('#overview'), { name: 'workspace-overview' })
  assert.deepEqual(requestedPmWorkspace(''), { name: 'projects' })
})

test('displays uncovered demand from decimal hours without floating-point residue', () => {
  assert.equal(displayHoursGap(0.3, 0.1, '1e-1'), '0,2')
  assert.equal(displayHoursGap(3, 4), '0')
  assert.equal(displayHoursGap(20, 16), '4')
  assert.equal(displayHoursGap(1.5, 0, '0'), '1,5')
})

test('formats signed What-if differences using exact available and impact values', () => {
  assert.equal(displayHoursDelta(0.3, 0.1, '3e-1', '1e-1'), '-0,2 giờ')
  assert.equal(displayHoursDelta(1, 2), '+1 giờ')
  assert.equal(displayHoursDelta(0, 0), '0 giờ')
  assert.equal(displayHoursDelta(1, 0, 'invalid'), '—')
})

test('totals optimization units exactly and omits a rate when there is no demand', () => {
  assert.deepEqual(summarizeHourUnits('2', '1', -1), {
    requested: '0,3', fulfilled: '0,2', unmet: '0,1', ratio: 0.667,
  })
  assert.deepEqual(summarizeHourUnits('0', '0', 0), { requested: '0', fulfilled: '0', unmet: '0', ratio: null })
  assert.equal(summarizeHourUnits('8' + '0'.repeat(631), '2' + '0'.repeat(631), -324)?.ratio, 0.8)
  assert.equal(summarizeHourUnits('not-units', '0', 0), null)
})
