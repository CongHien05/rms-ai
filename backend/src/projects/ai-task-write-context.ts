import type { EntityManager } from 'typeorm';
import { forbidden, unauthenticated, type Principal } from '../auth/auth-policy.js';
import type { UserAccount } from '../auth/user-account.entity.js';
import { decimalFromNumber, decimalText } from '../employees/decimal-hours.js';
import type { CapacityEntry } from '../employees/remaining-availability.service.js';
import { capacityDigest, isAiTaskOrigin, originFresh, type AiTaskOrigin } from './ai-task-origin.js';
import type { DecisionSnapshot } from './decisions/pm-decision.entity.js';

export function readStoredOrigin(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  try {
    return JSON.parse(value) as unknown;
  } catch {
    return null;
  }
}

export async function lockPmWriteContext(manager: EntityManager, principal: Principal, subject?: string) {
  const actor = principal.accountId;
  const accounts = new Map<string, UserAccount | undefined>();
  for (const id of [...new Set(subject ? [actor, subject] : [actor])].sort()) {
    const [account] = await manager.query(
      'SELECT id, role, disabledAt, employeeId FROM user_accounts WHERE id = ? LOCK IN SHARE MODE', [id],
    ) as UserAccount[];
    accounts.set(id, account);
  }
  const pm = accounts.get(actor);
  if (!pm || pm.disabledAt) throw unauthenticated();
  if (pm.role !== 'PM') throw forbidden();
  const [session] = await manager.query(
    'SELECT accountId, expiresAt FROM auth_sessions WHERE tokenDigest = ? LOCK IN SHARE MODE', [principal.tokenDigest],
  ) as { accountId: string; expiresAt: Date }[];
  if (!session || session.accountId !== actor) throw unauthenticated();
  // The row lock prevents session mutation, but time can pass while acquiring locks or writing.
  const assertSessionActive = () => {
    if (session.expiresAt <= new Date()) throw unauthenticated();
  };
  assertSessionActive();
  return { dev: subject ? accounts.get(subject) : undefined, assertSessionActive };
}

export async function lockFreshAiTask(manager: EntityManager, origin: AiTaskOrigin, dev?: UserAccount) {
  if (!originFresh(origin) || dev?.id !== origin.devAccountId || dev.role !== 'DEV' ||
      dev.employeeId !== origin.employeeId || dev.disabledAt) return false;
  const [sprint] = await manager.query(
    'SELECT sprintId FROM tasks WHERE id = ?', [origin.taskId],
  ) as { sprintId: string }[];
  if (!sprint) return false;
  const [scope] = await manager.query(
    'SELECT id FROM sprints WHERE id = ? AND projectId = ? LOCK IN SHARE MODE', [sprint.sprintId, origin.projectId],
  ) as { id: string }[];
  if (!scope) return false;
  const [task] = await manager.query(
    `SELECT workflowRevision, status, assigneeEmployeeId, estimatedHours, DATE_FORMAT(dueDate, '%Y-%m-%d') AS deadline
      FROM tasks WHERE id = ? AND sprintId = ? FOR UPDATE`, [origin.taskId, scope.id],
  ) as { workflowRevision: number; status: string; assigneeEmployeeId: string | null;
    estimatedHours: number | null; deadline: string | null }[];
  return !!task && task.workflowRevision === origin.taskRevision && task.status === 'TODO' &&
    task.assigneeEmployeeId === null && task.deadline === origin.deadline && task.estimatedHours !== null &&
    Number.isFinite(task.estimatedHours) && decimalText(decimalFromNumber(task.estimatedHours)) === origin.requiredHoursExact;
}

export function originMatchesDecision(origin: unknown, snapshot: DecisionSnapshot, pmAccountId: string,
  exact: { availableHoursExact: string; supportHoursExact: string }): origin is AiTaskOrigin {
  return isAiTaskOrigin(origin) && origin.projectId === snapshot.projectId && origin.pmAccountId === pmAccountId &&
    origin.employeeId === snapshot.employeeId && origin.skillId === snapshot.skillId && origin.weekStart === snapshot.weekStart &&
    origin.remainingHoursExact === exact.availableHoursExact && origin.supportHoursExact === exact.supportHoursExact &&
    Number.isFinite(snapshot.requiredHours) && snapshot.requiredHours === snapshot.supportHours &&
    decimalText(decimalFromNumber(snapshot.requiredHours)) === origin.requiredHoursExact;
}

export async function hasAiAllocationConflict(manager: EntityManager, origin: AiTaskOrigin) {
  const [row] = await manager.query(
    `SELECT (EXISTS(SELECT 1 FROM project_allocations WHERE aiTaskId = ? AND projectId = ? AND weekStart = ?)
      OR EXISTS(SELECT 1 FROM project_allocations WHERE employeeId = ? AND weekStart = ? AND projectId = ?)) AS conflict`,
    [origin.taskId, origin.projectId, origin.weekStart, origin.employeeId, origin.weekStart, origin.projectId],
  ) as { conflict: number }[];
  return row.conflict === 1;
}

export function matchesAiCapacity(origin: AiTaskOrigin, entry: CapacityEntry | undefined) {
  return !!entry && entry.capacity.status === 'AVAILABLE' && capacityDigest({
    ...entry.capacity, availabilityRevision: entry.revision,
  }) === origin.capacityDigest;
}
