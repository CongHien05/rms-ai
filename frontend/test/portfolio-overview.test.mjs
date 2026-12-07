import assert from 'node:assert/strict'
import test from 'node:test'
import { taskDeadlineBadge } from '../src/layout/calendarUrgency.ts'
import { readPortfolio } from '../src/projects/portfolioOverviewData.ts'
import { RISK_TREND_AXIS_TICKS } from '../src/projects/riskHistory.ts'

test('decodes valid portfolio overview metrics and risk freshness items', () => {
  const parsed = readPortfolio({
    asOf: '2026-12-06T12:00:00.000Z',
    nextCursor: null,
    totals: {
      projectCount: 1,
      sprintCount: 2,
      taskCount: 4,
      neverAssessedProjectCount: 0,
      needsReassessmentProjectCount: 1,
      unscoredProjectCount: 0,
      unknownFreshnessProjectCount: 0,
      tasksByStatus: { TODO: 1, IN_PROGRESS: 1, BLOCKED: 1, DONE: 1 },
      completion: { doneCount: 1, totalTaskCount: 4, ratio: 0.25 },
    },
    items: [
      {
        projectId: 'p1',
        name: 'Hệ thống cổng thanh toán',
        sprintCount: 2,
        taskCount: 4,
        completion: { doneCount: 1, totalTaskCount: 4, ratio: 0.25 },
        freshness: { status: 'needs_reassessment', reasons: ['TASK_INPUT_CHANGED'], unavailable: [] },
        latestAssessment: null,
      },
    ],
  })

  assert.ok(parsed)
  assert.equal(parsed.totals.projectCount, 1)
  assert.equal(parsed.projects[0].name, 'Hệ thống cổng thanh toán')
  assert.equal(parsed.projects[0].freshness.status, 'needs_reassessment')
})

test('rejects malformed portfolio payload without valid completion or status counts', () => {
  assert.equal(readPortfolio({ asOf: 'invalid', totals: {}, items: [] }), null)
  assert.equal(readPortfolio(null), null)
})

test('keeps approved 0%, 50%, 100% Risk Trend axis ticks and classifies task deadline urgency', () => {
  assert.deepEqual([...RISK_TREND_AXIS_TICKS], [0, 0.5, 1])
  assert.deepEqual(taskDeadlineBadge('2026-12-06', 'IN_PROGRESS', '2026-12-07'), {
    label: 'Quá hạn',
    tone: 'danger',
  })
  assert.deepEqual(taskDeadlineBadge('2026-12-08', 'TODO', '2026-12-07'), {
    label: 'Sắp hạn',
    tone: 'warning',
  })
  assert.deepEqual(taskDeadlineBadge(null, 'TODO', '2026-12-07'), {
    label: 'Thiếu hạn',
    tone: 'neutral',
  })
  assert.equal(taskDeadlineBadge('2026-12-01', 'DONE', '2026-12-07'), null)
})
