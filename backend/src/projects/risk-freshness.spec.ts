import { describe, expect, it, vi } from 'vitest';
import { TaskStatus } from '../tasks/task-status.enum.js';
import { compareRisk } from './project-risk-history.service.js';
import { riskDetail, type DetailRecord } from './risk-assessment-record.js';
import { riskFreshness } from './risk-freshness.js';
import { activeRiskProfile, canonicalSnapshot, featureSchema, inputPolicy, snapshotSchema } from './risk-snapshot.js';

const date = '2026-12-06';
const asOf = `${date}T01:02:34.000010Z`;
const projectId = 'project';
const task = { status: TaskStatus.TODO, dueDate: '2026-12-07' };
const grouped = [{ ...task, taskCount: 2, projectId }];

function row(): DetailRecord {
  return { id: 'a', projectId, capturedAt: asOf, completedAt: asOf, assessmentDate: date,
    actorAccountId: 'pm', status: 'scored', probability: 0, modelVersion: 'synthetic-logreg-v1',
    eligibleTaskCount: 2, openTasksMissingDeadline: 0, taskCount: 2,
    snapshotFingerprint: canonicalSnapshot(projectId, date, [task, task]).fingerprint,
    snapshotSchemaVersion: snapshotSchema, inputPolicyVersion: inputPolicy, scoringIdentity: activeRiskProfile()!.scoringIdentity,
    featureSchemaVersion: featureSchema, xaiSchemaVersion: null, featureProvenance: null, featureValues: null, explanation: null };
}

describe('reading stored risk', () => {
  it('distinguishes known freshness, multiplicity changes, unavailable input and absence', () => {
    vi.stubEnv('RISK_SCORING_PROFILE', '004');
    expect(riskFreshness(row(), grouped, asOf).status).toBe('current');
    expect(riskFreshness(row(), [{ ...grouped[0], taskCount: 3 }], asOf)).toMatchObject({
      status: 'needs_reassessment', reasons: ['TASK_INPUT_CHANGED'] });
    expect(riskFreshness(row(), null, asOf)).toMatchObject({ status: 'unknown', unavailable: ['TASK_INPUT_UNAVAILABLE'] });
    expect(riskFreshness(undefined, null, asOf).status).toBe('never_assessed');
    vi.unstubAllEnvs();
  });

  it('reports a known date mismatch independently of a failed Task read', () => {
    vi.stubEnv('RISK_SCORING_PROFILE', '004');
    expect(riskFreshness(row(), null, `${date}T17:00:00.000001Z`)).toEqual({
      status: 'needs_reassessment', reasons: ['ASSESSMENT_DATE_CHANGED'], unavailable: ['TASK_INPUT_UNAVAILABLE'],
    });
    vi.unstubAllEnvs();
  });

  it('compares scores with missing features/XAI as absent and rejects mismatched schemas', () => {
    vi.stubEnv('RISK_SCORING_PROFILE', '004');
    const base = riskDetail(row());
    const target = { ...base, assessmentId: 'b', probability: 0.25 };
    expect(compareRisk(base, target)).toMatchObject({ probabilityDelta: 0.25, features: null, contributions: null,
      compatibility: { scoreReason: null, featureReason: 'FEATURE_UNAVAILABLE', contributionReason: 'XAI_UNAVAILABLE' } });
    expect(compareRisk(base, { ...target, featureSchemaVersion: 'other' })).toMatchObject({
      probabilityDelta: null, compatibility: { scoreReason: 'MODEL_OR_SCHEMA_MISMATCH' } });
    expect(compareRisk(base, { ...target, probability: null })).toMatchObject({
      probabilityDelta: null, compatibility: { scoreReason: 'UNSCORED' } });
    vi.unstubAllEnvs();
  });
});
