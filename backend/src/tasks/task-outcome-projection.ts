import type { TaskWorkflowEvent, WorkflowState } from './task-workflow-event.entity.js';
import { TaskStatus } from './task-status.enum.js';

type Event = Pick<TaskWorkflowEvent, 'taskId' | 'workflowRevision' | 'occurredAt' | 'beforeState' | 'afterState' | 'assignmentSnapshot'>;
type CommittedObservation = {
  taskId: string;
  workflowRevision: number;
  state: WorkflowState;
  observedAt: Date;
};
export type EpisodeOutcome = {
  episodeId: string;
  cutoff: string | null;
} & ({ outcome: 'MATURE'; label: 0 | 1 } | { outcome: 'PENDING' | 'UNKNOWN' | 'CENSORED'; label: null });

function stateMatches(left: WorkflowState, right: WorkflowState) {
  return left.status === right.status && left.assigneeEmployeeId === right.assigneeEmployeeId &&
    left.dueDate === right.dueDate && left.estimatedHours === right.estimatedHours;
}

function vietnamCutoff(originalDeadline: string | null) {
  if (!originalDeadline || !/^\d{4}-\d{2}-\d{2}$/.test(originalDeadline)) return null;
  const date = new Date(originalDeadline + 'T00:00:00Z');
  if (!Number.isFinite(+date) || date.toISOString().slice(0, 10) !== originalDeadline) return null;
  return new Date(Date.parse(originalDeadline + 'T00:00:00+07:00') + 86_400_000);
}

/** Observations must come from committed primary reads with authoritative UTC observation bounds. */
export function projectAssignmentOutcome(
  start: Event, timeline: readonly Event[], observations: readonly CommittedObservation[], now: Date,
): EpisodeOutcome {
  const snapshot = start.assignmentSnapshot;
  const episodeId = `${start.taskId}:${start.workflowRevision}`;
  const cutoff = vietnamCutoff(snapshot?.originalDeadline ?? null);
  const meta = { episodeId, cutoff: cutoff?.toISOString() ?? null };
  const unknown = { ...meta, outcome: 'UNKNOWN', label: null } as const;
  const assignee = start.afterState.assigneeEmployeeId;
  if (!snapshot || snapshot.episodeId !== episodeId || snapshot.originalDeadline !== start.beforeState.dueDate ||
      !assignee || assignee === start.beforeState.assigneeEmployeeId || !cutoff) return unknown;

  const ordered = timeline.filter(event => event.taskId === start.taskId && event.workflowRevision > start.workflowRevision)
    .sort((left, right) => left.workflowRevision - right.workflowRevision);
  const known = observations.filter(item => item.taskId === start.taskId && item.observedAt <= now);
  const before = known.filter(item => item.observedAt < cutoff).sort((a, b) => +b.observedAt - +a.observedAt)[0];
  const after = known.filter(item => item.observedAt >= cutoff).sort((a, b) => +a.observedAt - +b.observedAt)[0];
  let revision = start.workflowRevision;
  let state = start.afterState;
  let stamp = +start.occurredAt;
  let censored = false;

  if (before && before.workflowRevision >= revision && stamp <= +before.observedAt) {
    for (const entry of ordered.filter(item => item.workflowRevision <= before.workflowRevision)) {
      if (entry.workflowRevision !== revision + 1 || !stateMatches(entry.beforeState, state) ||
          +entry.occurredAt < stamp || +entry.occurredAt > +before.observedAt) return unknown;
      revision = entry.workflowRevision;
      state = entry.afterState;
      stamp = +entry.occurredAt;
      censored ||= state.assigneeEmployeeId !== assignee;
    }
    if (before.workflowRevision !== revision || !stateMatches(before.state, state)) return unknown;
    if (censored) return { ...meta, outcome: 'CENSORED', label: null };
    if (after && after.workflowRevision === revision && stateMatches(after.state, state)) {
      return { ...meta, outcome: 'MATURE', label: state.status === TaskStatus.DONE ? 1 : 0 };
    }
  }
  return now < cutoff ? { ...meta, outcome: 'PENDING', label: null } : unknown;
}
