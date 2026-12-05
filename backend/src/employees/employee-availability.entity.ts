import { Column, Entity, Index, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import type { Relation } from 'typeorm';
import { exactHoursMaxLength } from './decimal-hours.js';
import { Employee } from './employee.entity.js';

@Entity({ name: 'employee_availability' })
@Index('IDX_employee_availability_week', ['weekStart', 'employeeId'])
export class EmployeeAvailability {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  employeeId: string;

  @PrimaryColumn({ type: 'date' })
  weekStart: string;

  @Column({ type: 'varchar', length: exactHoursMaxLength, charset: 'ascii', collation: 'ascii_bin' })
  declaredHoursExact: string;

  @Column({ type: 'int', unsigned: true, default: 1 })
  revision: number;

  @Column({ type: 'datetime', precision: 6, default: () => 'UTC_TIMESTAMP(6)' })
  updatedAt: Date;

  @ManyToOne(() => Employee, { onDelete: 'RESTRICT', onUpdate: 'RESTRICT' })
  @JoinColumn({ name: 'employeeId', foreignKeyConstraintName: 'FK_employee_availability_employee' })
  employee: Relation<Employee>;
}
