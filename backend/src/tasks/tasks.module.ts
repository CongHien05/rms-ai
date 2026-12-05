import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SprintsModule } from '../sprints/sprints.module.js';
import { Task } from './task.entity.js';
import { TasksController } from './tasks.controller.js';
import { TasksService } from './tasks.service.js';
import { DevTasksController } from './dev-tasks.controller.js';
import { TaskWriter } from './task-writer.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([Task]), SprintsModule],
  controllers: [TasksController, DevTasksController],
  providers: [TasksService, TaskWriter],
})
export class TasksModule {}
