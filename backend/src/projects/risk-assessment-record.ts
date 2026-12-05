import type { RiskAssessment } from './risk-assessment.entity.js';

export const utcFormat = '%Y-%m-%dT%H:%i:%s.%fZ';
export function sqlTime(utc: string) {
  return utc.replace('T', ' ').slice(0, -1);
}
export const assessmentSummaryColumns = `a.id, a.projectId, DATE_FORMAT(a.capturedAt, '${utcFormat}') AS capturedAt,
  DATE_FORMAT(a.completedAt, '${utcFormat}') AS completedAt, DATE_FORMAT(a.assessmentDate, '%Y-%m-%d') AS assessmentDate,
  a.status, a.probability, a.modelVersion, a.eligibleTaskCount, a.openTasksMissingDeadline, a.scoringIdentity,
  a.snapshotSchemaVersion, a.inputPolicyVersion, a.featureSchemaVersion`;
export const assessmentFreshnessColumns = `a.snapshotFingerprint, a.taskCount`;
export const assessmentDetailColumns = `${assessmentSummaryColumns}, ${assessmentFreshnessColumns},
  a.actorAccountId, a.xaiSchemaVersion, a.featureValues, a.featureProvenance, a.explanation`;

type Summary = Pick<RiskAssessment, 'id' | 'projectId' | 'capturedAt' | 'completedAt' | 'assessmentDate' |
  'status' | 'probability' | 'modelVersion' | 'eligibleTaskCount' | 'openTasksMissingDeadline' | 'scoringIdentity' |
  'snapshotSchemaVersion' | 'inputPolicyVersion' | 'featureSchemaVersion'>;
export type FreshnessRecord = Summary & Pick<RiskAssessment, 'snapshotFingerprint' | 'taskCount'>;
export type DetailRecord = Omit<RiskAssessment, 'requestKey' | 'snapshotBytes' | 'explanation' | 'featureValues'> & {
  explanation: RiskAssessment['explanation'] | string;
  featureValues: RiskAssessment['featureValues'] | string;
};

export function readRiskJson<T>(value: T | string): T {
  return typeof value === 'string' ? JSON.parse(value) as T : value;
}

export function riskSummary(row: Summary) {
  return {
    assessmentId: row.id, projectId: row.projectId, capturedAt: row.capturedAt, completedAt: row.completedAt,
    assessmentDate: row.assessmentDate, status: row.status, probability: row.probability, modelVersion: row.modelVersion,
    eligibleTaskCount: row.eligibleTaskCount, openTasksMissingDeadline: row.openTasksMissingDeadline,
    scoringIdentity: row.scoringIdentity, snapshotSchemaVersion: row.snapshotSchemaVersion,
    inputPolicyVersion: row.inputPolicyVersion, featureSchemaVersion: row.featureSchemaVersion,
  };
}

export function riskDetail(row: DetailRecord) {
  return {
    ...riskSummary(row), actorAccountId: row.actorAccountId, taskCount: row.taskCount,
    xaiSchemaVersion: row.xaiSchemaVersion,
    featureProvenance: row.featureProvenance,
    featureValues: readRiskJson<RiskAssessment['featureValues']>(row.featureValues),
    explanation: readRiskJson<RiskAssessment['explanation']>(row.explanation),
    horizon: { startDay: 1, endDay: 7, target: 'open_task_overdue' },
  };
}

export function riskReceipt(row: DetailRecord) {
  const explanation = readRiskJson<RiskAssessment['explanation']>(row.explanation);
  return {
    assessmentId: row.id, projectId: row.projectId, assessmentDate: row.assessmentDate,
    capturedAt: row.capturedAt, completedAt: row.completedAt, status: row.status,
    probability: row.probability, modelVersion: row.modelVersion,
    eligibleTaskCount: row.eligibleTaskCount, openTasksMissingDeadline: row.openTasksMissingDeadline,
    ...(explanation ? { explanation } : {}),
  };
}
