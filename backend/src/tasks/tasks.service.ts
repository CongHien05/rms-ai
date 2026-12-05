import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { type EntityManager, type Repository } from 'typeorm';
import type { Principal } from '../auth/auth-policy.js';
import { getAvailabilityWeek, isStoredWeekStart } from '../employees/availability-week.js';
import { Employee } from '../employees/employee.entity.js';
import { SprintsService } from '../sprints/sprints.service.js';
import type { AssignTaskDto } from './dto/task-workflow.dto.js';
import type { UpdateTaskDto } from './dto/update-task.dto.js';
import { TaskStatus } from './task-status.enum.js';
import { TaskWriter } from './task-writer.service.js';
import { requireRevision, taskConflict, taskNotFound, taskPage } from './task-workflow.js';
import { Task } from './task.entity.js';

export interface CreateTaskInput {
  title: string;
  dueDate?: string | null;
  estimatedHours?: number | null;
}

type Candidate = { employeeId: string; displayName: string };
export type TaskResponse = Pick<Task, 'id' | 'sprintId' | 'title' | 'status' | 'dueDate' | 'estimatedHours' | 'workflowRevision'> & {
  assignee: Candidate | null;
};

// Apply persists positive, canonical exact hours (coefficient followed by exponent).
const allocationEligibility = `a.projectId = ? AND a.weekStart = ? AND a.hoursExact REGEXP '^[1-9][0-9]*e'`;

@Injectable()
export class TasksService {
  constructor(
    @InjectRepository(Task) private readonly tasks: Repository<Task>,
    private readonly sprints: SprintsService,
    private readonly writer: TaskWriter,
  ) {}

  async create(sprintId: string, input: CreateTaskInput, actor: Principal): Promise<TaskResponse> {
    const title = input.title.trim();
    if (!title) throw new BadRequestException('Tiêu đề Task không được để trống.');
    return this.writer.run(actor, { sprintId }, async ({ manager, sprint }) => {
      const repo = manager.getRepository(Task);
      const task = repo.create({ sprintId: sprint.id, title, status: TaskStatus.TODO,
        dueDate: input.dueDate ?? null, estimatedHours: input.estimatedHours ?? null,
        assigneeEmployeeId: null, workflowRevision: 0 });
      return this.response(await repo.save(task));
    });
  }

  async findAllBySprint(sprintId: string, accountId: string): Promise<TaskResponse[]> {
    const sprint = await this.sprints.requireOwned(sprintId, accountId);
    const rows = await this.tasks.find({ where: { sprintId: sprint.id }, relations: { assignee: true } });
    return rows.map(row => this.response(row, row.assignee));
  }

  update(sprintId: string, taskId: string, input: UpdateTaskDto, actor: Principal): Promise<TaskResponse> {
    return this.writer.run(actor, { sprintId, taskId }, async ({ manager, task }) => {
      if (!task) throw taskNotFound();
      const { expectedRevision, dueDate, estimatedHours, status } = input;
      requireRevision(expectedRevision, task.workflowRevision);
      const updated = await this.writer.update(manager, task, {
        ...(dueDate !== undefined ? { dueDate } : {}),
        ...(estimatedHours !== undefined ? { estimatedHours } : {}),
        ...(status !== undefined ? { status } : {}),
      });
      return this.withAssignee(manager, updated);
    });
  }

  async candidates(sprintId: string, taskId: string, actor: Principal, query: Record<string, unknown>) {
    const { limit, offset } = taskPage(query);
    const sprint = await this.sprints.requireOwned(sprintId, actor.accountId);
    const task = await this.tasks.findOneBy({ id: taskId, sprintId: sprint.id });
    if (!task) throw taskNotFound();
    const weekStart = this.currentWeekStart();
    if (task.status === TaskStatus.DONE) return { weekStart, items: [], hasMore: false };
    const rows = await this.tasks.manager.query(`SELECT e.id AS employeeId, e.displayName
      FROM employees e JOIN user_accounts u ON u.employeeId = e.id
      WHERE u.role = 'DEV' AND u.disabledAt IS NULL AND EXISTS (
        SELECT 1 FROM project_allocations a WHERE a.employeeId = e.id AND ${allocationEligibility})
      ORDER BY e.displayName, e.id LIMIT ? OFFSET ?`, [sprint.projectId, weekStart, limit + 1, offset]) as Candidate[];
    return { weekStart, items: rows.slice(0, limit), hasMore: rows.length > limit };
  }

  assign(sprintId: string, taskId: string, input: AssignTaskDto, actor: Principal): Promise<TaskResponse> {
    const selected = input.assigneeEmployeeId?.toLowerCase() ?? null;
    const week = input.eligibilityWeekStart;
    if (selected ? !week || !isStoredWeekStart(week) : week !== undefined) {
      throw new BadRequestException('Hãy chọn tuần phân công hợp lệ.');
    }
    const requestWeek = selected ? this.currentWeekStart() : undefined;
    const checkWeek = () => {
      if (week !== requestWeek || requestWeek !== this.currentWeekStart()) {
        throw taskConflict('ASSIGNMENT_WEEK_CHANGED', 'Tuần phân công đã đổi. Hãy tải lại danh sách ứng viên.');
      }
    };
    return this.writer.run(actor, { sprintId, taskId, targetEmployeeId: selected }, async ({ manager, project, task, target, beforeCommit }) => {
      if (!task) throw taskNotFound();
      requireRevision(input.expectedRevision, task.workflowRevision);
      if (task.status === TaskStatus.DONE) throw taskConflict('TASK_DONE', 'Hãy mở lại Task trước khi đổi phân công.');
      if (selected === task.assigneeEmployeeId) return this.withAssignee(manager, task);
      if (selected) {
        checkWeek();
        const [allocation] = await manager.query(`SELECT 1 FROM project_allocations a
          WHERE a.employeeId = ? AND ${allocationEligibility} LIMIT 1`, [selected, project.id, requestWeek]);
        if (target?.role !== 'DEV' || target.disabledAt || target.employeeId !== selected || !allocation) {
          throw taskConflict('ASSIGNEE_NOT_ELIGIBLE', 'Nhân sự không đủ điều kiện phân công.');
        }
        checkWeek();
        beforeCommit(checkWeek);
      }
      return this.withAssignee(manager, await this.writer.update(manager, task, { assigneeEmployeeId: selected }));
    });
  }

  currentWeekStart() {
    return getAvailabilityWeek().weekStart;
  }

  private async withAssignee(manager: EntityManager, task: Task) {
    const employee = task.assigneeEmployeeId
      ? await manager.getRepository(Employee).findOneBy({ id: task.assigneeEmployeeId }) : null;
    return this.response(task, employee);
  }

  private response(task: Task, employee?: Employee | null): TaskResponse {
    return { id: task.id, sprintId: task.sprintId, title: task.title, status: task.status ?? TaskStatus.TODO,
      dueDate: task.dueDate ?? null, estimatedHours: task.estimatedHours ?? null, workflowRevision: task.workflowRevision,
      assignee: employee ? { employeeId: employee.id, displayName: employee.displayName } : null };
  }
}
