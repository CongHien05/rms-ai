import { expect, it } from 'vitest';
import { projectAssignmentOutcome } from './task-outcome-projection.js';
import { TaskStatus } from './task-status.enum.js';

const beforeState = { status: TaskStatus.TODO, assigneeEmployeeId: null, dueDate: '2026-12-10', estimatedHours: 2.125 };
const assigned = { ...beforeState, assigneeEmployeeId: 'dev' };
const start = {
  taskId: 'task', workflowRevision: 1, occurredAt: new Date('2026-12-10T02:00:00Z'), beforeState, afterState: assigned,
  assignmentSnapshot: { episodeId: 'task:1', originalDeadline: beforeState.dueDate,
    assignmentTimestamp: '2026-12-10T02:00:00Z', estimatedHours: 2.125, weekStart: '2026-12-07' },
};
const done = {
  ...start, workflowRevision: 2, occurredAt: new Date('2026-12-10T15:00:00Z'), beforeState: assigned,
  afterState: { ...assigned, status: TaskStatus.DONE }, assignmentSnapshot: null,
};
const reopen = {
  ...done, workflowRevision: 3, occurredAt: new Date('2026-12-10T16:00:00Z'),
  beforeState: done.afterState, afterState: { ...assigned, dueDate: '2026-12-14' },
};
const beforeCutoff = '2026-12-10T16:59:59.999Z';
const cutoff = '2026-12-10T17:00:00.000Z';
const at = (event: Pick<typeof done, 'taskId' | 'workflowRevision' | 'afterState'>, observedAt: string) => ({
  taskId: event.taskId, workflowRevision: event.workflowRevision, state: event.afterState, observedAt: new Date(observedAt),
});

it('labels from committed observations that bracket the Vietnam cutoff', () => {
  expect(projectAssignmentOutcome(start, [done], [at(done, beforeCutoff), at(done, cutoff)], new Date(cutoff)))
    .toEqual({ episodeId: 'task:1', cutoff, outcome: 'MATURE', label: 1 });
});

it('uses the original deadline and accounts for a reopen before cutoff', () => {
  expect(projectAssignmentOutcome(start, [reopen, done], [at(reopen, beforeCutoff), at(reopen, cutoff)], new Date(cutoff)))
    .toMatchObject({ cutoff, outcome: 'MATURE', label: 0 });
});

it('preserves pending before cutoff and unknown if the transaction can straddle cutoff', () => {
  expect(projectAssignmentOutcome(start, [done], [], new Date(beforeCutoff)).outcome).toBe('PENDING');
  const beforeDone = { ...done, workflowRevision: 1, afterState: assigned };
  expect(projectAssignmentOutcome(start, [done], [at(beforeDone, beforeCutoff), at(done, cutoff)], new Date(cutoff)))
    .toMatchObject({ outcome: 'UNKNOWN', label: null });
  expect(projectAssignmentOutcome(start, [done], [at(done, cutoff)], new Date(cutoff)).outcome).toBe('UNKNOWN');
});

it('censors a proved pre-cutoff unassignment and rejects a revision gap', () => {
  const unassigned = { ...done, afterState: beforeState };
  expect(projectAssignmentOutcome(start, [unassigned], [at(unassigned, beforeCutoff)], new Date(cutoff)))
    .toMatchObject({ outcome: 'CENSORED', label: null });
  expect(projectAssignmentOutcome(start, [reopen], [at(reopen, beforeCutoff), at(reopen, cutoff)], new Date(cutoff)).outcome)
    .toBe('UNKNOWN');
});

it('keeps a prior cutoff result despite later events and refuses legacy data without an opening event', () => {
  const later = { ...reopen, occurredAt: new Date('2026-12-10T17:00:01Z') };
  const observations = [at(done, beforeCutoff), at(done, cutoff), at(later, '2026-12-10T17:00:02Z')];
  expect(projectAssignmentOutcome(start, [later, done], observations, new Date('2026-12-11')).label).toBe(1);
  expect(projectAssignmentOutcome(done, [], observations, new Date('2026-12-11')).outcome).toBe('UNKNOWN');
});
