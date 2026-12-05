import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFreshness, readRiskItem, readRiskPage, riskScore, trendSegments } from '../src/projects/riskHistory.ts'

function item(id, probability, overrides = {}) {
  return { assessmentId: id, projectId: 'p1', assessmentDate: '2026-12-06',
    capturedAt: '2026-12-06T01:00:01.123456Z', completedAt: '2026-12-06T01:00:02.123456Z',
    status: probability === null ? 'no_tasks_due_in_window' : 'scored', eligibleTaskCount: probability === null ? 0 : 1,
    openTasksMissingDeadline: 0, probability, modelVersion: probability === null ? null : 'synthetic-logreg-v1',
    scoringIdentity: 'model', snapshotSchemaVersion: 'snapshot', inputPolicyVersion: 'policy', featureSchemaVersion: 'features',
    ...overrides }
}

test('trend retains a real zero and separates unscored, incompatible and unverified assessments', () => {
  const newest = [item('g', 0.6, { scoringIdentity: null }), item('f', .4, { featureSchemaVersion: 'new' }),
    item('e', .5), item('d', .4), item('c', null), item('b', .2), item('a', 0)].map(row => readRiskItem(row, 'p1'))
  assert.deepEqual(trendSegments(newest), [
    [{ index: 0, score: 0 }, { index: 1, score: .2 }],
    [{ index: 3, score: .4 }, { index: 4, score: .5 }], [{ index: 5, score: .4 }], [{ index: 6, score: .6 }],
  ])
  assert.equal(riskScore(newest.at(-1).assessment), '0%')
  assert.notEqual(riskScore(newest[4].assessment), '0%')
})

test('history rejects items outside the active project and preserves the cursor and microseconds', () => {
  const source = item('a', .3)
  const page = { items: [source], asOf: source.completedAt, nextCursor: 'next', latest: null }
  assert.equal(readRiskPage(page, 'p1').items[0].capturedAt, source.capturedAt)
  assert.equal(readRiskPage(page, 'p1').nextCursor, 'next')
  assert.equal(readRiskPage(page, 'p2'), null)
})

test('unknown freshness differs from missing assessment', () => {
  assert.deepEqual(readFreshness({ status: 'unknown', unavailable: ['TASK_INPUT_UNAVAILABLE'] }),
    { status: 'unknown', reasons: ['TASK_INPUT_UNAVAILABLE'] })
  assert.deepEqual(readFreshness({ status: 'never_assessed' }), { status: 'never_assessed', reasons: [] })
})
