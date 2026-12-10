import type { EntityManager } from 'typeorm';
import { getAvailabilityWeek } from '../employees/availability-week.js';
import { aiRemainingSemantics } from '../projects/decisions/decision-availability-evidence.entity.js';
import { isAiTaskOrigin } from '../projects/ai-task-origin.js';
import { readStoredOrigin } from '../projects/ai-task-write-context.js';
import type { Task } from './task.entity.js';
import { TaskStatus } from './task-status.enum.js';
import type { WorkflowEventType, WorkflowState } from './task-workflow-event.entity.js';

function state(task: Task): WorkflowState {
  const { status, assigneeEmployeeId, dueDate, estimatedHours } = task;
  return { status, assigneeEmployeeId, dueDate, estimatedHours };
}

function eventType(before: WorkflowState, after: WorkflowState): WorkflowEventType {
  if (before.assigneeEmployeeId !== after.assigneeEmployeeId) {
    if (!after.assigneeEmployeeId) return 'UNASSIGNED';
    return before.assigneeEmployeeId ? 'REASSIGNED' : 'ASSIGNED';
  }
  if (before.status === after.status) return 'DETAILS_CHANGED';
  if (after.status === TaskStatus.DONE) return 'DONE';
  return before.status === TaskStatus.DONE ? 'REOPENED' : 'STATUS_CHANGED';
}

async function inference(manager: EntityManager, before: Task, employeeId: string, week: string) {
  const [row, duplicate] = await manager.query(
    `SELECT a.id AS allocationId, a.decisionId, a.projectId, a.skillId, a.hoursExact, e.taskContext
      FROM project_allocations a JOIN decision_availability_evidence e ON e.decisionId = a.decisionId
      JOIN sprints s ON s.projectId = a.projectId
      WHERE s.id = ? AND a.aiTaskId = ? AND a.employeeId = ? AND a.weekStart = ? AND e.semantics = ? LIMIT 2`,
    [before.sprintId, before.id, employeeId, week, aiRemainingSemantics],
  ) as { allocationId: string; decisionId: string; projectId: string; skillId: string; hoursExact: string; taskContext: unknown }[];
  if (!row || duplicate) return null;
  const origin = readStoredOrigin(row.taskContext);
  if (!isAiTaskOrigin(origin) || origin.taskId !== before.id || origin.taskRevision !== before.workflowRevision ||
      origin.employeeId !== employeeId || origin.projectId !== row.projectId || origin.skillId !== row.skillId ||
      origin.weekStart !== week || origin.supportHoursExact !== row.hoursExact) return null;
  const result = { origin, allocationId: row.allocationId, decisionId: row.decisionId };
  return Buffer.byteLength(JSON.stringify(result)) <= 4096 ? result : null;
}

export async function appendTaskWorkflowEvent(manager: EntityManager, before: Task, after: Task) {
  const [clock] = await manager.query("SELECT DATE_FORMAT(UTC_TIMESTAMP(6), '%Y-%m-%dT%H:%i:%s.%fZ') AS at") as { at: string }[];
  const beforeState = state(before);
  const afterState = state(after);
  const kind = eventType(beforeState, afterState);
  const assigned = kind === 'ASSIGNED' || kind === 'REASSIGNED';
  const weekStart = getAvailabilityWeek(new Date(clock.at)).weekStart;
  const assignmentSnapshot = assigned ? {
    episodeId: `${after.id}:${after.workflowRevision}`, assignmentTimestamp: clock.at,
    originalDeadline: before.dueDate, estimatedHours: before.estimatedHours, weekStart,
  } : null;
  const inferenceProvenance = assigned ? await inference(manager, before, after.assigneeEmployeeId!, weekStart) : null;
  // Preserve microseconds and use the same database timestamp in the event and episode snapshot.
  await manager.query(`INSERT INTO task_workflow_events
    (taskId, workflowRevision, occurredAt, eventType, beforeState, afterState, assignmentSnapshot, inferenceProvenance, provenance)
    VALUES (?, ?, STR_TO_DATE(?, '%Y-%m-%dT%H:%i:%s.%fZ'), ?, ?, ?, ?, ?, 'SYNTHETIC_TASK_WRITER_V1')`,
  [after.id, after.workflowRevision, clock.at, kind, JSON.stringify(beforeState), JSON.stringify(afterState),
    assignmentSnapshot && JSON.stringify(assignmentSnapshot), inferenceProvenance && JSON.stringify(inferenceProvenance)]);
}
