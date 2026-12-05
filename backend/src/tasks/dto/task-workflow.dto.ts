import { IsEnum, IsInt, IsUUID, Matches, Max, Min, ValidateIf } from 'class-validator';
import { TaskStatus } from '../task-status.enum.js';
import { maxTaskRevision } from '../task-workflow.js';

export class TaskRevisionDto {
  // Missing revision is rejected after resource authorization; null is invalid.
  @ValidateIf((_object, value) => value !== undefined)
  @IsInt()
  @Min(0)
  @Max(maxTaskRevision)
  expectedRevision?: number;
}

export class DevTaskStatusDto extends TaskRevisionDto {
  @IsEnum(TaskStatus)
  status: TaskStatus;
}

export class AssignTaskDto extends TaskRevisionDto {
  @ValidateIf((_object, value) => value !== null)
  @IsUUID()
  assigneeEmployeeId: string | null;

  @ValidateIf((_object, value) => value !== undefined)
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  eligibilityWeekStart?: string;
}
