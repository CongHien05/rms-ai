import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { CurrentAccount, Roles, type Principal } from '../auth/auth-policy.js';
import { CreateTaskDto } from './dto/create-task.dto.js';
import { UpdateTaskDto } from './dto/update-task.dto.js';
import { AssignTaskDto } from './dto/task-workflow.dto.js';
import { TasksService, type TaskResponse } from './tasks.service.js';

@Controller('sprints/:sprintId/tasks')
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  @Roles('PM')
  @Post()
  create(
    @CurrentAccount() account: Principal,
    @Param('sprintId', ParseUUIDPipe) sprintId: string,
    @Body() body: CreateTaskDto,
  ): Promise<TaskResponse> {
    return this.tasksService.create(sprintId, body, account);
  }

  @Roles('PM')
  @Get()
  findAll(
    @CurrentAccount() account: Principal,
    @Param('sprintId', ParseUUIDPipe) sprintId: string,
  ): Promise<TaskResponse[]> {
    return this.tasksService.findAllBySprint(sprintId, account.accountId);
  }

  @Roles('PM')
  @Patch(':taskId')
  update(
    @CurrentAccount() account: Principal,
    @Param('sprintId', ParseUUIDPipe) sprintId: string,
    @Param('taskId', ParseUUIDPipe) taskId: string,
    @Body() body: UpdateTaskDto,
  ): Promise<TaskResponse> {
    return this.tasksService.update(sprintId, taskId, body, account);
  }

  @Roles('PM')
  @Get(':taskId/assignment-candidates')
  candidates(@CurrentAccount() account: Principal, @Param('sprintId', ParseUUIDPipe) sprintId: string,
    @Param('taskId', ParseUUIDPipe) taskId: string, @Query() query: Record<string, unknown>) {
    return this.tasksService.candidates(sprintId, taskId, account, query);
  }

  @Roles('PM')
  @Put(':taskId/assignment')
  assign(@CurrentAccount() account: Principal, @Param('sprintId', ParseUUIDPipe) sprintId: string,
    @Param('taskId', ParseUUIDPipe) taskId: string, @Body() body: AssignTaskDto) {
    return this.tasksService.assign(sprintId, taskId, body, account);
  }
}
