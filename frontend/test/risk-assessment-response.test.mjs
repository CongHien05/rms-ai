import assert from 'node:assert/strict'
import { test } from 'node:test'
import { parseRiskAssessment } from '../src/projects/riskAssessmentResponse.ts'

const core = {
  projectId: 'project-1', assessmentDate: '2026-12-04', status: 'scored',
  probability: 0.2637220822888594, modelVersion: 'synthetic-logreg-v1',
  eligibleTaskCount: 1, openTasksMissingDeadline: 0,
}
const contribution = (featureName, featureValue, value) => ({ featureName, featureValue, contribution: value })
const explanation = {
  intercept: 0.17176573870114065, logit: -1.0267118229935226,
  contributions: [
    contribution('eligible_task_count', 1, 0.38775679253811374),
    contribution('blocked_task_count', 1, 1.5982452756635226),
    contribution('todo_task_count', 0, 0),
    contribution('due_within_two_days_count', 0, 0),
    contribution('mean_days_to_due', 7, -3.1844796298962996),
  ],
}
const parse = response => parseRiskAssessment(response, core.projectId)

test('selects the strongest nonzero feature in each direction using the scored payload', () => {
  assert.deepEqual(parse({ ...core, explanation }), {
    ...core,
    factors: [
      { label: 'Số công việc đang bị chặn', value: '1', contribution: 1.5982452756635226 },
      { label: 'Số ngày trung bình còn lại đến hạn', value: '7 ngày', contribution: -3.1844796298962996 },
    ],
    contributions: [
      { label: 'Số công việc mở đến hạn trong cửa sổ', value: '1', contribution: 0.38775679253811374 },
      { label: 'Số công việc đang bị chặn', value: '1', contribution: 1.5982452756635226 },
      { label: 'Số công việc chưa làm', value: '0', contribution: 0 },
      { label: 'Số công việc đến hạn trong 2 ngày', value: '0', contribution: 0 },
      { label: 'Số ngày trung bình còn lại đến hạn', value: '7 ngày', contribution: -3.1844796298962996 },
    ],
  })
})

test('keeps a legacy score without explanation and accepts both probability endpoints', () => {
  for (const probability of [0, core.probability, 1]) {
    const response = { ...core, probability }
    assert.deepEqual(parse(response), { ...response, factors: [] })
  }
})

test('keeps a valid score when explanation is malformed or inconsistent', () => {
  const invalid = [
    null,
    { ...explanation, contributions: explanation.contributions.slice(1) },
    { ...explanation, contributions: [...explanation.contributions].reverse() },
    { ...explanation, logit: explanation.logit + 0.1 },
    { ...explanation, intercept: Infinity },
  ]
  for (const value of invalid) {
    assert.deepEqual(parse({ ...core, explanation: value }), { ...core, factors: [] })
  }
  const changed = { ...core, probability: 0.4 }
  assert.deepEqual(parse({ ...changed, explanation }), { ...changed, factors: [] })
})

test('rejects invalid scores, wrong Project IDs, dates and status values', () => {
  for (const probability of [-0.01, 1.01, Infinity, NaN, '0.26', null]) {
    assert.equal(parse({ ...core, probability, explanation }), null)
  }
  assert.equal(parse({ ...core, projectId: 'project-2', explanation }), null)
  assert.equal(parse({ ...core, assessmentDate: '2026-02-31' }), null)
  assert.equal(parse({ ...core, status: 'unknown' }), null)
  assert.equal(parse({ ...core, eligibleTaskCount: 0 }), null)
})

test('keeps both unscored statuses without a probability or explanation', () => {
  const missing = { ...core, status: 'missing_deadlines', openTasksMissingDeadline: 1, probability: null, modelVersion: null }
  const empty = { ...core, status: 'no_tasks_due_in_window', eligibleTaskCount: 0, probability: null, modelVersion: null }
  for (const response of [missing, empty]) {
    assert.deepEqual(parse({ ...response, explanation }), response)
    assert.equal(parse({ ...response, probability: 0.26 }), null)
  }
})

test('keeps the explanation from Python inference for 10,000 eligible tasks', () => {
  const result = parse({
    ...core, probability: 1, eligibleTaskCount: 10_000,
    explanation: {
      intercept: explanation.intercept, logit: 17679.817976170063,
      contributions: [
        contribution('eligible_task_count', 10_000, 3877.5679253811372),
        contribution('blocked_task_count', 0, 0),
        contribution('todo_task_count', 10_000, 10400.511236595587),
        contribution('due_within_two_days_count', 10_000, 3402.02197411605),
        contribution('mean_days_to_due', 1, -0.45492566141375707),
      ],
    },
  })
  assert.equal(result.probability, 1)
  assert.deepEqual(result.factors.map(factor => Math.sign(factor.contribution)), [1, -1])
})
