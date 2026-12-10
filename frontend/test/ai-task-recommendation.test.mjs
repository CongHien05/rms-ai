import assert from 'node:assert/strict'
import test from 'node:test'
import { decodeTaskRecommendation, demoLabel, latestRecommendationRequest, snapshotExpiry } from '../src/projects/aiTaskRecommendation.ts'

const scope = { projectId: 'project', taskId: 'task', taskRevision: 3, skillId: 'skill', requestId: 'request' }
const base = {
  ...scope, outcome: 'ML_RANKED', handoff: 'REVIEW_PENDING', capturedAt: '2026-12-07T05:00:00.000Z',
  observedDate: '2026-12-07', weekStart: '2026-12-07', estimatedHoursExact: '12e0', eligibleCount: 1,
  unscoredCount: 0, exclusions: { MISSING_DECLARATION: 2 },
  model: {
    modelVersion: 'rms013-mlp0-v1-A-forest', featureSchemaVersion: 'recommendation-mlp0-features-v1',
    trainingSource: 'SYNTHETIC', displayLabel: demoLabel, provenanceId: 'a'.repeat(64), datasetVersion: 'synthetic',
  },
  candidates: [{
    employeeId: 'employee', displayName: 'Example', remainingHoursExact: '14e0', workloadRatio: 0.25,
    activeTaskCount: 1, source: 'ML', score: 0.7, selectionReceipt: null, expiresAt: null,
    explanation: { kind: 'MEAN_TREE_PATH', basis: 'RAW_PROBABILITY', baseValue: 0.5, rawValue: 0.7,
      factors: [{ feature: 'activeTaskCount', contribution: 0.2 }] },
  }],
}

test('decodes the approved ML model, provenance, candidate ranking and closed XAI', () => {
  const parsed = decodeTaskRecommendation(base, scope)
  assert.equal(parsed.model.modelVersion, 'rms013-mlp0-v1-A-forest')
  assert.equal(parsed.model.datasetVersion, 'synthetic')
  assert.equal(parsed.candidates[0].explanation.factors[0].feature, 'activeTaskCount')
  assert.equal(parsed.candidates[0].score, 0.7)
})

test('rejects an old Project, Task, skill, revision or request even when the payload otherwise decodes', () => {
  for (const key of Object.keys(scope)) assert.equal(decodeTaskRecommendation(base, { ...scope, [key]: 'old' }), null)
})

test('accepts a bounded selection receipt only for an active ML handoff with matching expiry', () => {
  const selectionReceipt = 'ai-selection-v1.Zg.' + 'a'.repeat(43)
  const candidate = { ...base.candidates[0], selectionReceipt, expiresAt: '2026-12-07T05:05:00.000Z' }
  const enabled = { ...base, handoff: 'AVAILABLE', candidates: [candidate] }
  assert.equal(decodeTaskRecommendation(enabled, scope).candidates[0].selectionReceipt, selectionReceipt)
  assert.equal(decodeTaskRecommendation({ ...enabled, handoff: 'REVIEW_PENDING' }, scope), null)
  assert.equal(decodeTaskRecommendation({ ...enabled, candidates: [{ ...candidate, expiresAt: '2026-12-08T00:00:00Z' }] }, scope), null)
})

test('rejects v3 or legacy handoff proof on a read-only selection and rejects Set B', () => {
  const unsafe = { ...base, candidates: [{ ...base.candidates[0], selectionReceipt: 'legacy-proof' }] }
  const research = { ...base, model: { ...base.model, modelVersion: 'rms013-mlp0-v1-B-forest' } }
  assert.equal(decodeTaskRecommendation(unsafe, scope), null)
  assert.equal(decodeTaskRecommendation(research, scope), null)
})

test('keeps fallback labels, missing counts, and no ML score', () => {
  const fallback = {
    ...base, outcome: 'RULE_BASED_FALLBACK', model: null,
    candidates: [{ ...base.candidates[0], source: 'RULE_BASED', score: null, activeTaskCount: null,
      explanation: { kind: 'BUSINESS_RULE', basis: 'ELIGIBILITY_AND_REMAINING_HOURS' } }],
  }
  const result = decodeTaskRecommendation(fallback, scope)
  assert.equal(result.candidates[0].score, null)
  assert.equal(result.candidates[0].activeTaskCount, null)
  assert.equal(result.exclusions.MISSING_DECLARATION, 2)
  assert.equal(decodeTaskRecommendation({
    ...fallback, candidates: [{ ...fallback.candidates[0], score: 0.5 }],
  }, scope), null)
})

test('handles empty and candidate limit states without fabricating results', () => {
  for (const [outcome, eligibleCount] of [['NO_ELIGIBLE_CANDIDATE', 0], ['CANDIDATE_LIMIT', 101]]) {
    const result = decodeTaskRecommendation({ ...base, model: null, candidates: [], outcome, eligibleCount }, scope)
    assert.equal(result.outcome, outcome)
    assert.deepEqual(result.candidates, [])
  }
})

test('stale response cannot become active after Task, skill, mode or Project switches', () => {
  const ranking = latestRecommendationRequest()
  const first = ranking.start()
  ranking.cancel()
  assert.equal(ranking.accepts(first), false)
  const second = ranking.start()
  const third = ranking.start()
  assert.equal(second.signal.aborted, true)
  assert.equal(ranking.accepts(second), false)
  assert.equal(ranking.accepts(third), true)
  ranking.cancel()
  assert.equal(ranking.accepts(third), false)
})

test('expires a selection after five minutes or at Vietnam midnight, whichever comes first', () => {
  assert.equal(snapshotExpiry(base), Date.parse('2026-12-07T05:05:00.000Z'))
  assert.equal(snapshotExpiry({ ...base, capturedAt: '2026-12-07T16:59:30.000Z' }),
    Date.parse('2026-12-07T17:00:00.000Z'))
})
