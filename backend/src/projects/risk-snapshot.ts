import { createHash } from 'node:crypto';
import { BadGatewayException } from '@nestjs/common';
import { TaskStatus } from '../tasks/task-status.enum.js';
import { riskFeatureNames, type RiskPrediction, type RiskRequest } from './risk-client.js';

export const snapshotSchema = 'risk-input-v1';
export const inputPolicy = 'task-overdue-7d-v1';
const modelVersion = 'synthetic-logreg-v1';
const scoringIdentity = `${modelVersion}:004:2b5063fce9352e2207d30fbdcdac9b3cfa49bc807be92bf4713c0dd0b9cc8139`;
export const featureSchema = 'risk-features-v1';
export const xaiSchema = 'risk-logit-v1';
export const maxRiskTasks = 10_000;
export const maxSnapshotBytes = 1024 * 1024;
export type SnapshotTask = RiskRequest['tasks'][number];
export type FeatureValues = Record<(typeof riskFeatureNames)[number], number>;

const vietnamDate = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit',
});

export function assessmentDateInVietnam(now: Date): string {
  const parts = Object.fromEntries(vietnamDate.formatToParts(now).map(({ type, value }) => [type, value]));
  return `${parts.year}-${parts.month}-${parts.day}`;
}

function asciiCompare(a: string, b: string) {
  return a === b ? 0 : a < b ? -1 : 1;
}

export function canonicalSnapshot(projectId: string, assessmentDate: string, tasks: SnapshotTask[]) {
  const ordered = [...tasks].sort((a, b) => asciiCompare(a.status, b.status) ||
    asciiCompare(a.dueDate ?? '', b.dueDate ?? ''));
  const request = { projectId, assessmentDate, tasks: ordered.map(({ status, dueDate }) => ({ status, dueDate })) };
  const body = JSON.stringify(request);
  const bytes = Buffer.from(body, 'utf8');
  return { request, body, bytes, fingerprint: createHash('sha256').update(bytes).digest() };
}

export function activeRiskProfile() {
  // The 010 release ships profile 004. Deployments that cannot verify it can explicitly set 'unverified'.
  return (process.env.RISK_SCORING_PROFILE ?? '004') === '004' ? { modelVersion, scoringIdentity } : null;
}

export function snapshotFeatures(snapshot: RiskRequest, prediction: RiskPrediction) {
  const day = Date.parse(`${snapshot.assessmentDate}T00:00:00Z`);
  const features: FeatureValues = {
    eligible_task_count: 0, blocked_task_count: 0, todo_task_count: 0,
    due_within_two_days_count: 0, mean_days_to_due: 0,
  };
  let missing = 0;
  for (const task of snapshot.tasks) {
    if (task.status === TaskStatus.DONE) continue;
    if (task.dueDate === null) { missing++; continue; }
    const offset = (Date.parse(`${task.dueDate}T00:00:00Z`) - day) / 86_400_000;
    if (offset < 1 || offset > 7) continue;
    features.eligible_task_count++;
    if (task.status === TaskStatus.BLOCKED) features.blocked_task_count++;
    if (task.status === TaskStatus.TODO) features.todo_task_count++;
    if (offset <= 2) features.due_within_two_days_count++;
    features.mean_days_to_due += offset;
  }
  const eligible = features.eligible_task_count;
  const status = missing ? 'missing_deadlines' : eligible ? 'scored' : 'no_tasks_due_in_window';
  if (prediction.projectId !== snapshot.projectId || prediction.status !== status ||
      prediction.eligibleTaskCount !== eligible || prediction.openTasksMissingDeadline !== missing) {
    throw new BadGatewayException('Kết quả đánh giá không khớp dữ liệu công việc đã gửi.');
  }
  const profile = activeRiskProfile();
  if (!profile || prediction.modelVersion !== profile.modelVersion || prediction.status !== 'scored') {
    return { scoringIdentity: null, featureSchemaVersion: null, xaiSchemaVersion: null,
      featureValues: null, featureProvenance: null, explanation: null };
  }
  features.mean_days_to_due /= eligible;
  const proposed = prediction.explanation;
  const explanation = proposed?.contributions.every(term =>
    Math.abs(term.featureValue - features[term.featureName]) <= 1e-12) &&
    Buffer.byteLength(JSON.stringify({ features, proposed })) <= 8192 ? proposed : null;
  return { scoringIdentity: profile.scoringIdentity, featureSchemaVersion: featureSchema,
    xaiSchemaVersion: explanation ? xaiSchema : null, featureValues: features,
    featureProvenance: explanation ? 'verified_upstream' as const : 'derived_from_input_v1' as const, explanation };
}
