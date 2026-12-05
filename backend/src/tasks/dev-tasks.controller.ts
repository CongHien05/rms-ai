import { Body, Controller, Get, HttpException, Param, ParseUUIDPipe, Patch, Query, ServiceUnavailableException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { CurrentAccount, forbidden, Roles, type Principal } from '../auth/auth-policy.js';
import { DevTaskStatusDto } from './dto/task-workflow.dto.js';
import { TaskWriter } from './task-writer.service.js';
import { devTransitions, requireRevision, taskConflict, taskNotFound, taskPage } from './task-workflow.js';
import type { Task } from './task.entity.js';

type DevTask = Pick<Task, 'id' | 'title' | 'status' | 'dueDate' | 'workflowRevision'> & { projectName: string; sprintName: string };
type Counts = { total: number; todo: number; inProgress: number; blocked: number; done: number };

@Controller('auth/me/tasks')
export class DevTasksController {
  constructor(private readonly database: DataSource, private readonly writer: TaskWriter) {}

  @Roles('DEV')
  @Get()
  async list(@CurrentAccount() actor: Principal, @Query() query: Record<string, unknown>) {
    if (!actor.employeeId) throw forbidden();
    const { limit, offset } = taskPage(query);
    try {
      return await this.database.transaction('REPEATABLE READ', async manager => {
        const rows = await manager.query(`SELECT t.id, t.title, t.status, DATE_FORMAT(t.dueDate, '%Y-%m-%d') AS dueDate,
            t.workflowRevision, s.name AS sprintName, p.name AS projectName
          FROM tasks t JOIN sprints s ON s.id = t.sprintId JOIN projects p ON p.id = s.projectId
          WHERE t.assigneeEmployeeId = ? ORDER BY t.id LIMIT ? OFFSET ?`, [actor.employeeId, limit + 1, offset]) as DevTask[];
        const [counts] = await manager.query(`SELECT COUNT(*) AS total,
            COUNT(CASE WHEN status = 'TODO' THEN 1 END) AS todo,
            COUNT(CASE WHEN status = 'IN_PROGRESS' THEN 1 END) AS inProgress,
            COUNT(CASE WHEN status = 'BLOCKED' THEN 1 END) AS blocked,
            COUNT(CASE WHEN status = 'DONE' THEN 1 END) AS done
          FROM tasks WHERE assigneeEmployeeId = ?`, [actor.employeeId]) as Record<keyof Counts, string>[];
        const totals = { total: Number(counts.total), todo: Number(counts.todo), inProgress: Number(counts.inProgress),
          blocked: Number(counts.blocked), done: Number(counts.done) };
        return { items: rows.slice(0, limit), counts: totals, hasMore: rows.length > limit };
      });
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw new ServiceUnavailableException('Không tải được công việc cá nhân.');
    }
  }

  @Roles('DEV')
  @Patch(':taskId/status')
  update(@CurrentAccount() actor: Principal, @Param('taskId', ParseUUIDPipe) taskId: string,
    @Body() body: DevTaskStatusDto): Promise<DevTask> {
    if (!actor.employeeId) throw forbidden();
    return this.writer.run(actor, { taskId }, async ({ manager, project, sprint, task }) => {
      if (!task) throw taskNotFound();
      requireRevision(body.expectedRevision, task.workflowRevision);
      if (task.status !== body.status && !devTransitions[task.status]?.includes(body.status)) {
        throw taskConflict('TASK_TRANSITION_NOT_ALLOWED', 'Không thể chuyển sang trạng thái đã chọn.');
      }
      const { id, title, status, dueDate, workflowRevision } = await this.writer.update(manager, task,
        { status: body.status }, actor.employeeId ?? undefined);
      return { id, title, status, dueDate, workflowRevision, projectName: project.name, sprintName: sprint.name };
    });
  }
}
