import { Column, Entity, Index, JoinColumn, ManyToOne, PrimaryColumn, type Relation } from 'typeorm';
import type { AiTaskOrigin } from '../projects/ai-task-origin.js';
import { Task } from './task.entity.js';
import type { TaskStatus } from './task-status.enum.js';

export type WorkflowState = {
  status: TaskStatus;
  assigneeEmployeeId: string | null;
  dueDate: string | null;
  estimatedHours: number | null;
};

export type AssignmentSnapshot = {
  episodeId: string;
  assignmentTimestamp: string;
  originalDeadline: string | null;
  estimatedHours: number | null;
  weekStart: string;
};

export type InferenceProvenance = { decisionId: string; allocationId: string; origin: AiTaskOrigin };
export type WorkflowEventType = 'ASSIGNED' | 'REASSIGNED' | 'UNASSIGNED' | 'DONE' | 'REOPENED' | 'STATUS_CHANGED' | 'DETAILS_CHANGED';

@Entity({ name: 'task_workflow_events' })
@Index('IDX_task_workflow_occurred', ['occurredAt', 'taskId', 'workflowRevision'])
export class TaskWorkflowEvent {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  taskId: string;

  @PrimaryColumn({ type: 'int', unsigned: true })
  workflowRevision: number;

  @Column({ type: 'datetime', precision: 6 })
  occurredAt: Date;

  @Column({ type: 'varchar', length: 24 })
  eventType: WorkflowEventType;

  @Column({ type: 'json' })
  beforeState: WorkflowState;

  @Column({ type: 'json' })
  afterState: WorkflowState;

  @Column({ type: 'json', nullable: true })
  assignmentSnapshot: AssignmentSnapshot | null;

  @Column({ type: 'json', nullable: true })
  inferenceProvenance: InferenceProvenance | null;

  @Column({ type: 'varchar', length: 32 })
  provenance: 'SYNTHETIC_TASK_WRITER_V1';

  @ManyToOne(() => Task, { onDelete: 'RESTRICT', onUpdate: 'RESTRICT' })
  @JoinColumn({ name: 'taskId', foreignKeyConstraintName: 'FK_task_workflow_task' })
  task: Relation<Task>;
}
