import { BadRequestException, NotFoundException } from '@nestjs/common';
import type { Repository } from 'typeorm';
import type { SprintsService } from '../sprints/sprints.service.js';
import { TaskWriter } from './task-writer.service.js';
import { TaskStatus } from './task-status.enum.js';
import { Task } from './task.entity.js';
import { TasksService } from './tasks.service.js';

describe('TasksService', () => {
  const owner = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  const actor = { accountId: owner, role: 'PM' as const, employeeId: null, tokenDigest: 'test' };
  const projectId = '11111111-1111-4111-8111-111111111111';
  const sprintId = '22222222-2222-4222-8222-222222222222';
  const otherSprintId = '99999999-9999-4999-8999-999999999999';
  const taskId = '33333333-3333-4333-8333-333333333333';
  let repository: {
    create: ReturnType<typeof vi.fn>;
    save: ReturnType<typeof vi.fn>;
    findBy: ReturnType<typeof vi.fn>;
    findOneBy: ReturnType<typeof vi.fn>;
    update: ReturnType<typeof vi.fn>;
  };
  let sprintsService: { requireOwned: ReturnType<typeof vi.fn> };
  let service: TasksService;

  beforeEach(() => {
    repository = {
      create: vi.fn(),
      save: vi.fn(),
      findBy: vi.fn(),
      findOneBy: vi.fn(),
      update: vi.fn(async () => ({ affected: 1 })),
    };
    Object.assign(repository, { find: repository.findBy });
    sprintsService = { requireOwned: vi.fn() };
    const writer = {
      update: TaskWriter.prototype.update,
      async run(_actor: unknown, scope: { sprintId: string; taskId?: string }, work: (context: unknown) => Promise<unknown>) {
        const sprint = await sprintsService.requireOwned(scope.sprintId, owner);
        const task = scope.taskId ? await repository.findOneBy({ id: scope.taskId, sprintId: scope.sprintId }) : null;
        return work({ sprint, task, manager: { getRepository: () => repository } });
      },
    };
    service = new TasksService(
      repository as unknown as Repository<Task>,
      sprintsService as unknown as SprintsService,
      writer as unknown as TaskWriter,
    );
  });

  it('creates a task under an existing sprint', async () => {
    sprintsService.requireOwned.mockResolvedValue({
      id: sprintId,
      projectId,
      name: 'Sprint 1',
    });
    const task = {
      id: taskId,
      sprintId,
      title: 'Task 1',
      status: TaskStatus.TODO,
      dueDate: '2026-12-01',
      estimatedHours: 3.5,
      workflowRevision: 0,
      assigneeEmployeeId: null,
    } as Task;
    repository.create.mockReturnValue(task);
    repository.save.mockResolvedValue(task);

    await expect(
      service.create(sprintId, {
        title: '  Task 1  ',
        dueDate: '2026-12-01',
        estimatedHours: 3.5,
      }, actor),
    ).resolves.toEqual({
      id: taskId,
      sprintId,
      title: 'Task 1',
      status: TaskStatus.TODO,
      dueDate: '2026-12-01',
      estimatedHours: 3.5,
      workflowRevision: 0,
      assignee: null,
    });
    expect(repository.create).toHaveBeenCalledWith({
      sprintId,
      title: 'Task 1',
      status: TaskStatus.TODO,
      dueDate: '2026-12-01',
      estimatedHours: 3.5,
      workflowRevision: 0,
      assigneeEmployeeId: null,
    });
  });

  it('rejects creation when the sprint does not exist', async () => {
    sprintsService.requireOwned.mockRejectedValue(
      new NotFoundException('Không tìm thấy Sprint.'),
    );

    await expect(
      service.create(sprintId, { title: 'Task 1' }, actor),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(repository.save).not.toHaveBeenCalled();
  });

  it('rejects an empty task title', async () => {
    await expect(
      service.create(sprintId, { title: '   ' }, actor),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(sprintsService.requireOwned).not.toHaveBeenCalled();
  });

  it('lists only tasks for the requested sprint', async () => {
    sprintsService.requireOwned.mockResolvedValue({
      id: sprintId,
      projectId,
      name: 'Sprint 1',
    });
    repository.findBy.mockResolvedValue([
      {
        id: taskId,
        sprintId,
        title: 'Task 1',
        status: TaskStatus.TODO,
        dueDate: null,
        estimatedHours: null,
        workflowRevision: 0,
        assigneeEmployeeId: null,
      } as Task,
    ]);

    await expect(service.findAllBySprint(sprintId, owner)).resolves.toEqual([
      {
        id: taskId,
        sprintId,
        title: 'Task 1',
        status: TaskStatus.TODO,
        dueDate: null,
        estimatedHours: null,
        workflowRevision: 0,
        assignee: null,
      },
    ]);
    expect(repository.findBy).toHaveBeenCalledWith({ where: { sprintId }, relations: { assignee: true } });
  });

  it('updates task status without losing planning fields', async () => {
    sprintsService.requireOwned.mockResolvedValue({
      id: sprintId,
      projectId,
      name: 'Sprint 1',
    });
    const existingTask = {
      id: taskId,
      sprintId,
      title: 'Task 1',
      status: TaskStatus.TODO,
      dueDate: '2026-12-01',
      estimatedHours: 3.5,
      workflowRevision: 0,
      assigneeEmployeeId: null,
    } as Task;
    repository.findOneBy.mockResolvedValue(existingTask);

    await expect(
      service.update(sprintId, taskId, { status: TaskStatus.IN_PROGRESS, expectedRevision: 0 }, actor),
    ).resolves.toEqual({
      id: taskId,
      sprintId,
      title: 'Task 1',
      status: TaskStatus.IN_PROGRESS,
      dueDate: '2026-12-01',
      estimatedHours: 3.5,
      workflowRevision: 1,
      assignee: null,
    });
    expect(repository.findOneBy).toHaveBeenCalledWith({
      id: taskId,
      sprintId,
    });
  });

  it('rejects status update when sprint does not exist', async () => {
    sprintsService.requireOwned.mockRejectedValue(
      new NotFoundException('Không tìm thấy Sprint.'),
    );

    await expect(
      service.update(sprintId, taskId, { status: TaskStatus.DONE, expectedRevision: 0 }, actor),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(repository.findOneBy).not.toHaveBeenCalled();
  });

  it('rejects status update when task does not exist in sprint', async () => {
    sprintsService.requireOwned.mockResolvedValue({
      id: sprintId,
      projectId,
      name: 'Sprint 1',
    });
    repository.findOneBy.mockResolvedValue(null);

    await expect(
      service.update(sprintId, taskId, { status: TaskStatus.DONE, expectedRevision: 0 }, actor),
    ).rejects.toThrow('Không tìm thấy Task.');
  });

  it('rejects status update when task belongs to a different sprint and keeps data unchanged', async () => {
    sprintsService.requireOwned.mockResolvedValue({
      id: otherSprintId,
      projectId,
      name: 'Sprint 2',
    });
    // Task exists in DB under sprintId, so query with otherSprintId returns null
    repository.findOneBy.mockResolvedValue(null);

    await expect(
      service.update(otherSprintId, taskId, { status: TaskStatus.DONE, expectedRevision: 0 }, actor),
    ).rejects.toThrow('Không tìm thấy Task.');

    expect(repository.findOneBy).toHaveBeenCalledWith({
      id: taskId,
      sprintId: otherSprintId,
    });
    expect(repository.save).not.toHaveBeenCalled();
  });

  it('updates one planning field and preserves every omitted field', async () => {
    sprintsService.requireOwned.mockResolvedValue({
      id: sprintId,
      projectId,
      name: 'Sprint 1',
    });
    const existingTask = {
      id: taskId,
      sprintId,
      title: 'Task 1',
      status: TaskStatus.BLOCKED,
      dueDate: '2026-12-01',
      estimatedHours: 3.5,
      workflowRevision: 0,
      assigneeEmployeeId: null,
    } as Task;
    repository.findOneBy.mockResolvedValue(existingTask);

    await expect(
      service.update(sprintId, taskId, { dueDate: '2026-12-15', expectedRevision: 0 }, actor),
    ).resolves.toEqual({
      id: taskId,
      sprintId,
      title: 'Task 1',
      status: TaskStatus.BLOCKED,
      dueDate: '2026-12-15',
      estimatedHours: 3.5,
      workflowRevision: 1,
      assignee: null,
    });
  });

  it('clears nullable planning fields when PATCH explicitly sends null', async () => {
    sprintsService.requireOwned.mockResolvedValue({
      id: sprintId,
      projectId,
      name: 'Sprint 1',
    });
    const existingTask = {
      id: taskId,
      sprintId,
      title: 'Task 1',
      status: TaskStatus.IN_PROGRESS,
      dueDate: '2026-12-01',
      estimatedHours: 3.5,
      workflowRevision: 0,
      assigneeEmployeeId: null,
    } as Task;
    repository.findOneBy.mockResolvedValue(existingTask);

    await expect(
      service.update(sprintId, taskId, {
        dueDate: null,
        estimatedHours: null,
        expectedRevision: 0,
      }, actor),
    ).resolves.toEqual({
      id: taskId,
      sprintId,
      title: 'Task 1',
      status: TaskStatus.IN_PROGRESS,
      dueDate: null,
      estimatedHours: null,
      workflowRevision: 1,
      assignee: null,
    });
  });

  it('takes the revision from the locked Task and rejects stale writes before updating', async () => {
    sprintsService.requireOwned.mockResolvedValue({ id: sprintId });
    repository.findOneBy.mockResolvedValue({ id: taskId, sprintId, workflowRevision: 4 });
    await expect(service.update(sprintId, taskId, { expectedRevision: 3, dueDate: null }, actor))
      .rejects.toMatchObject({ status: 409 });
    await expect(service.update(sprintId, taskId, { dueDate: null }, actor))
      .rejects.toMatchObject({ status: 428 });
    expect(repository.update).not.toHaveBeenCalled();
  });

  it('keeps the revision on no-op and updates only changed fields with a CAS predicate', async () => {
    sprintsService.requireOwned.mockResolvedValue({ id: sprintId });
    repository.findOneBy.mockResolvedValue({ id: taskId, sprintId, workflowRevision: 4, status: TaskStatus.TODO,
      dueDate: null, estimatedHours: 3.5, assigneeEmployeeId: null });
    await expect(service.update(sprintId, taskId, { expectedRevision: 4, dueDate: null }, actor))
      .resolves.toMatchObject({ workflowRevision: 4 });
    expect(repository.update).not.toHaveBeenCalled();
    await expect(service.update(sprintId, taskId, { expectedRevision: 4, dueDate: null, estimatedHours: 8.25 }, actor))
      .resolves.toMatchObject({ workflowRevision: 5, estimatedHours: 8.25 });
    expect(repository.update).toHaveBeenCalledExactlyOnceWith({ id: taskId, sprintId, workflowRevision: 4 },
      { estimatedHours: 8.25, workflowRevision: 5 });
  });
});
