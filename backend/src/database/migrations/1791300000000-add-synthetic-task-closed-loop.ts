import type { MigrationInterface, QueryRunner } from 'typeorm';
import { verifySyntheticGate3Target } from '../synthetic-gate3-target.js';

export const syntheticTaskClosedLoopMigration = 'AddSyntheticTaskClosedLoop1791300000000';

export class AddSyntheticTaskClosedLoop1791300000000 implements MigrationInterface {
  async up(runner: QueryRunner) {
    await verifySyntheticGate3Target(runner.manager, runner.connection.options);
    const [id] = await runner.query(`SELECT CHARACTER_SET_NAME AS charset, COLLATION_NAME AS collation, COLUMN_TYPE AS columnType
      FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='tasks' AND COLUMN_NAME='id'`) as
      { charset: string; collation: string; columnType: string }[];
    if (!id || id.columnType !== 'varchar(36)' || !/^[a-z0-9_]+$/i.test(id.charset) || !/^[a-z0-9_]+$/i.test(id.collation)) {
      throw new Error('Migration 013 cannot confirm the tasks.id type and collation.');
    }
    const uuid = `VARCHAR(36) CHARACTER SET ${id.charset} COLLATE ${id.collation}`;
    await runner.query(`ALTER TABLE decision_availability_evidence ADD COLUMN taskContext JSON NULL,
      DROP CONSTRAINT CK_dae_semantics,
      ADD CONSTRAINT CK_dae_semantics CHECK ((semantics = 'remaining-v1' AND taskContext IS NULL)
        OR (semantics = 'remaining-ai-v3' AND taskContext IS NOT NULL))`);
    await runner.query(`ALTER TABLE project_allocations
      ADD COLUMN aiTaskId ${uuid} NULL DEFAULT NULL,
      ADD UNIQUE INDEX UQ_alloc_ai_task_week (aiTaskId, projectId, weekStart),
      ADD CONSTRAINT FK_alloc_ai_task FOREIGN KEY (aiTaskId) REFERENCES tasks(id) ON DELETE RESTRICT ON UPDATE RESTRICT`);
    await runner.query(`CREATE TABLE task_workflow_events (
      taskId ${uuid} NOT NULL, workflowRevision INT UNSIGNED NOT NULL, occurredAt DATETIME(6) NOT NULL,
      eventType VARCHAR(24) NOT NULL, beforeState JSON NOT NULL, afterState JSON NOT NULL,
      assignmentSnapshot JSON NULL, inferenceProvenance JSON NULL, provenance VARCHAR(32) NOT NULL,
      PRIMARY KEY (taskId, workflowRevision), INDEX IDX_task_workflow_occurred (occurredAt, taskId, workflowRevision),
      CONSTRAINT FK_task_workflow_task FOREIGN KEY (taskId) REFERENCES tasks(id) ON DELETE RESTRICT ON UPDATE RESTRICT
    ) ENGINE=InnoDB`);
  }

  async down(runner: QueryRunner) {
    await verifySyntheticGate3Target(runner.manager, runner.connection.options);
    const [row] = await runner.query(`SELECT (
      EXISTS(SELECT 1 FROM task_workflow_events) OR EXISTS(SELECT 1 FROM project_allocations WHERE aiTaskId IS NOT NULL)
      OR EXISTS(SELECT 1 FROM decision_availability_evidence WHERE taskContext IS NOT NULL OR semantics='remaining-ai-v3')
    ) AS hasEvidence`) as { hasEvidence: number }[];
    if (row.hasEvidence) throw new Error('Migration 013 contains committed evidence. Stop writers and preserve the schema; use a backup for recovery.');
    await runner.query('ALTER TABLE project_allocations DROP FOREIGN KEY FK_alloc_ai_task');
    await runner.query('ALTER TABLE project_allocations DROP INDEX UQ_alloc_ai_task_week, DROP COLUMN aiTaskId');
    await runner.query(`ALTER TABLE decision_availability_evidence DROP CONSTRAINT CK_dae_semantics,
      DROP COLUMN taskContext, ADD CONSTRAINT CK_dae_semantics CHECK (semantics = 'remaining-v1')`);
    await runner.query('DROP TABLE task_workflow_events');
  }
}
