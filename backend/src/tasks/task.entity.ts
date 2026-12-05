import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import type { Relation } from 'typeorm';
import { Employee } from '../employees/employee.entity.js';
import { Sprint } from '../sprints/sprint.entity.js';
import { TaskStatus } from './task-status.enum.js';

@Entity({ name: 'tasks' })
@Index('IDX_tasks_assignee_employee', ['assigneeEmployeeId'])
export class Task {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 36 })
  sprintId: string;

  @Column({ type: 'text' })
  title: string;

  @Column({
    type: 'varchar',
    length: 20,
    default: TaskStatus.TODO,
  })
  status: TaskStatus;

  @Column({ type: 'date', nullable: true })
  dueDate: string | null;

  @Column({ type: 'double', nullable: true })
  estimatedHours: number | null;

  @Column({ type: 'varchar', length: 36, nullable: true, default: null })
  assigneeEmployeeId: string | null;

  @Column({ type: 'int', unsigned: true, default: 0 })
  workflowRevision: number;

  @ManyToOne(() => Employee, { nullable: true, onDelete: 'RESTRICT', onUpdate: 'RESTRICT' })
  @JoinColumn({ name: 'assigneeEmployeeId', foreignKeyConstraintName: 'FK_tasks_assignee_employee' })
  assignee: Relation<Employee> | null;

  @ManyToOne(() => Sprint, (sprint) => sprint.tasks, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'sprintId' })
  sprint: Relation<Sprint>;
}
