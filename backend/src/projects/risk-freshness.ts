import type { EntityManager } from 'typeorm';
import type { FreshnessRecord } from './risk-assessment-record.js';
import { activeRiskProfile, assessmentDateInVietnam, canonicalSnapshot, inputPolicy,
  snapshotSchema, type SnapshotTask } from './risk-snapshot.js';

export type TaskInputGroup = SnapshotTask & { projectId: string; taskCount: number | string };
export const groupedTaskInput = `SELECT s.projectId, t.status, DATE_FORMAT(t.dueDate, '%Y-%m-%d') AS dueDate,
  COUNT(*) AS taskCount FROM sprints s JOIN tasks t ON t.sprintId=s.id`;

export async function readProjectTaskInput(manager: EntityManager, projectId: string): Promise<TaskInputGroup[] | null> {
  try {
    return await manager.query(`${groupedTaskInput} WHERE s.projectId=?
      GROUP BY s.projectId, t.status, t.dueDate`, [projectId]);
  } catch {
    return null;
  }
}

export function riskFreshness(row: FreshnessRecord | undefined, input: TaskInputGroup[] | null, asOf: string) {
  if (!row) return { status: 'never_assessed' as const, reasons: [], unavailable: [] };
  const reasons: string[] = [];
  const unavailable: string[] = [];
  if (row.assessmentDate !== assessmentDateInVietnam(new Date(asOf))) reasons.push('ASSESSMENT_DATE_CHANGED');
  if (row.inputPolicyVersion !== inputPolicy) reasons.push('INPUT_POLICY_CHANGED');
  if (row.snapshotSchemaVersion !== snapshotSchema) unavailable.push('INPUT_SCHEMA_UNAVAILABLE');
  else if (!input) unavailable.push('TASK_INPUT_UNAVAILABLE');
  else if (inputChanged(row, input)) reasons.push('TASK_INPUT_CHANGED');

  if (row.status === 'scored') {
    const active = activeRiskProfile();
    if (!active) unavailable.push('MODEL_IDENTITY_UNAVAILABLE');
    else if (row.modelVersion !== active.modelVersion || (row.scoringIdentity && row.scoringIdentity !== active.scoringIdentity)) {
      reasons.push('MODEL_CHANGED');
    } else if (!row.scoringIdentity) unavailable.push('MODEL_IDENTITY_UNAVAILABLE');
  }
  return { status: reasons.length ? 'needs_reassessment' as const : unavailable.length ? 'unknown' as const : 'current' as const,
    reasons, unavailable };
}

function inputChanged(row: FreshnessRecord, groups: TaskInputGroup[]) {
  // Only expand the groups when the count still fits the previously accepted snapshot.
  if (groups.reduce((sum, item) => sum + Number(item.taskCount), 0) !== row.taskCount) return true;
  const tasks: SnapshotTask[] = [];
  for (const { status, dueDate, taskCount } of groups) {
    for (let i = 0; i < Number(taskCount); i++) tasks.push({ status, dueDate });
  }
  return !canonicalSnapshot(row.projectId, row.assessmentDate, tasks).fingerprint.equals(row.snapshotFingerprint);
}
