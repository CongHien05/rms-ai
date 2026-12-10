import { HttpException, Injectable, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import { DataSource, type EntityManager } from 'typeorm';
import { AuthSession } from '../auth/auth-session.entity.js';
import { forbidden, type Principal, unauthenticated } from '../auth/auth-policy.js';
import { UserAccount } from '../auth/user-account.entity.js';
import { Project } from '../projects/project.entity.js';
import { Sprint } from '../sprints/sprint.entity.js';
import { Task } from './task.entity.js';
import { maxTaskRevision, taskConflict, taskNotFound } from './task-workflow.js';
import { closedLoopDemo } from '../projects/ai-task-origin.js';
import { appendTaskWorkflowEvent } from './task-workflow-journal.js';

const exclusive = { mode: 'pessimistic_write' } as const;

type TaskChanges = Partial<Pick<Task, 'status' | 'dueDate' | 'estimatedHours' | 'assigneeEmployeeId'>>;
type Scope = { taskId?: string; sprintId?: string; targetEmployeeId?: string | null };
type WriteContext = {
  manager: EntityManager;
  project: Project;
  sprint: Sprint;
  task: Task | null;
  target: UserAccount | null;
  beforeCommit: (check: () => void) => void;
};

@Injectable()
export class TaskWriter {
  constructor(private readonly database: DataSource) {}

  async run<T>(actor: Principal, scope: Scope, operation: (context: WriteContext) => Promise<T>): Promise<T> {
    const runner = this.database.createQueryRunner();
    let committing = false;
    try {
      await runner.connect();
      await runner.startTransaction('READ COMMITTED');
      const manager = runner.manager;
      const tasks = manager.getRepository(Task);
      const sprints = manager.getRepository(Sprint);
      const accounts = manager.getRepository(UserAccount);
      const sprintId = scope.sprintId ?? (await tasks.findOneBy({ id: scope.taskId }))?.sprintId;
      if (!sprintId) throw taskNotFound();
      const discoveredSprint = await sprints.findOneBy({ id: sprintId });
      if (!discoveredSprint) {
        if (actor.role === 'DEV') throw taskNotFound();
        throw new NotFoundException('Không tìm thấy Sprint.');
      }
      const targetId = scope.targetEmployeeId
        ? (await accounts.findOneBy({ employeeId: scope.targetEmployeeId }))?.id
        : undefined;
      const lockedAccounts = new Map<string, UserAccount | null>();
      for (const id of [...new Set([actor.accountId, ...(targetId ? [targetId] : [])])].sort()) {
        // The MySQL driver can emit FOR SHARE for MariaDB 10.x, which requires LOCK IN SHARE MODE.
        const [account] = await manager.query('SELECT id, role, employeeId, disabledAt FROM user_accounts WHERE id = ? LOCK IN SHARE MODE', [id]) as UserAccount[];
        lockedAccounts.set(id, account ?? null);
      }
      const [session] = await manager.query('SELECT accountId, expiresAt FROM auth_sessions WHERE tokenDigest = ? LOCK IN SHARE MODE', [actor.tokenDigest]) as AuthSession[];
      const [project] = await manager.query('SELECT id, name, pmAccountId FROM projects WHERE id = ? LOCK IN SHARE MODE', [discoveredSprint.projectId]) as Project[];
      const [sprint] = await manager.query('SELECT id, projectId, name FROM sprints WHERE id = ? LOCK IN SHARE MODE', [sprintId]) as Sprint[];
      const account = lockedAccounts.get(actor.accountId);
      if (!account || account.disabledAt || !session || session.accountId !== account.id || session.expiresAt <= new Date()) {
        throw unauthenticated();
      }
      if (account.role !== actor.role || account.employeeId !== actor.employeeId ||
          (actor.role !== 'PM' && actor.role !== 'DEV')) throw forbidden();
      if (!project || sprint?.projectId !== project.id) {
        if (actor.role === 'DEV') throw taskNotFound();
        throw new NotFoundException('Không tìm thấy Sprint hoặc Project.');
      }
      if (actor.role === 'PM' && project.pmAccountId !== actor.accountId) throw forbidden();
      const task = scope.taskId ? await tasks.findOne({ where: { id: scope.taskId, sprintId: sprint.id }, lock: exclusive }) : null;
      if (session.expiresAt <= new Date()) throw unauthenticated();
      if ((scope.taskId && !task) || (actor.role === 'DEV' && (!actor.employeeId || task?.assigneeEmployeeId !== actor.employeeId))) {
        throw taskNotFound();
      }

      let check: (() => void) | undefined;
      const result = await operation({ manager, project, sprint, task, target: targetId ? lockedAccounts.get(targetId) ?? null : null,
        beforeCommit: callback => { check = callback; } });
      if (session.expiresAt <= new Date()) throw unauthenticated();
      check?.();
      committing = true;
      await runner.commitTransaction();
      return result;
    } catch (error) {
      if (runner.isTransactionActive) await runner.rollbackTransaction().catch(() => undefined);
      if (error instanceof HttpException) throw error;
      throw new ServiceUnavailableException({ statusCode: 503,
        code: committing ? 'TASK_WRITE_OUTCOME_UNKNOWN' : 'TASK_WRITE_UNAVAILABLE',
        message: 'Chưa xác nhận được cập nhật Task. Hãy tải lại dữ liệu.' });
    } finally {
      await runner.release().catch(() => undefined);
    }
  }

  async update(manager: EntityManager, task: Task, changes: TaskChanges, employeeId?: string): Promise<Task> {
    const fields = Object.entries(changes).filter(([key, value]) => task[key as keyof TaskChanges] !== value);
    if (!fields.length) return task;
    if (task.workflowRevision === maxTaskRevision) {
      throw taskConflict('TASK_REVISION_EXHAUSTED', 'Task đã đạt giới hạn phiên bản.');
    }
    const patch: TaskChanges = Object.fromEntries(fields);
    const where = { id: task.id, sprintId: task.sprintId, workflowRevision: task.workflowRevision,
      ...(employeeId ? { assigneeEmployeeId: employeeId } : {}) };
    const next = { ...patch, workflowRevision: task.workflowRevision + 1 };
    const result = await manager.getRepository(Task).update(where, next);
    if (result.affected !== 1) throw taskConflict('TASK_REVISION_CONFLICT', 'Task đã thay đổi. Hãy tải lại trước khi sửa.');
    const updated = { ...task, ...next };
    if (closedLoopDemo(manager.connection?.options)) await appendTaskWorkflowEvent(manager, task, updated);
    return updated;
  }
}
