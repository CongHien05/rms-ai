import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AddTaskAssignment1791270000000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    const [employeeId] = await queryRunner.query(`
      SELECT COLUMN_TYPE AS columnType, CHARACTER_SET_NAME AS charset, COLLATION_NAME AS collation
      FROM information_schema.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'employees' AND COLUMN_NAME = 'id'`);
    if (employeeId?.columnType !== 'varchar(36)' || !/^[a-z0-9_]+$/i.test(employeeId.charset) ||
        !/^[a-z0-9_]+$/i.test(employeeId.collation)) {
      throw new Error('Kiểu hoặc collation của employees.id không phù hợp với migration Task Assignment.');
    }
    await queryRunner.query(`ALTER TABLE tasks
      ADD COLUMN assigneeEmployeeId VARCHAR(36) CHARACTER SET ${employeeId.charset} COLLATE ${employeeId.collation} NULL DEFAULT NULL,
      ADD COLUMN workflowRevision INT UNSIGNED NOT NULL DEFAULT 0,
      ADD INDEX IDX_tasks_assignee_employee (assigneeEmployeeId),
      ADD CONSTRAINT FK_tasks_assignee_employee FOREIGN KEY (assigneeEmployeeId)
        REFERENCES employees (id) ON DELETE RESTRICT ON UPDATE RESTRICT`);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE tasks
      DROP FOREIGN KEY FK_tasks_assignee_employee,
      DROP INDEX IDX_tasks_assignee_employee,
      DROP COLUMN assigneeEmployeeId,
      DROP COLUMN workflowRevision`);
  }
}
