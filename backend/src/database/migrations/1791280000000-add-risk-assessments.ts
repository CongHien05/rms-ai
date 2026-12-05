import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AddRiskAssessments1791280000000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    async function uuidColumn(table: string) {
      const [column] = await queryRunner.query(`SELECT COLUMN_TYPE AS columnType,
        CHARACTER_SET_NAME AS charset, COLLATION_NAME AS collation FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=? AND COLUMN_NAME='id'`, [table]);
      if (column?.columnType !== 'varchar(36)' || !/^[a-z0-9_]+$/i.test(column.charset) ||
          !/^[a-z0-9_]+$/i.test(column.collation)) {
        throw new Error(`Kiểu hoặc collation của ${table}.id không phù hợp với Risk Assessment.`);
      }
      return `VARCHAR(36) CHARACTER SET ${column.charset} COLLATE ${column.collation}`;
    }
    const projectId = await uuidColumn('projects');
    const accountId = await uuidColumn('user_accounts');
    await queryRunner.query(`CREATE TABLE risk_assessments (
      id VARCHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL PRIMARY KEY,
      projectId ${projectId} NOT NULL,
      actorAccountId ${accountId} NOT NULL,
      requestKey VARCHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
      capturedAt DATETIME(6) NOT NULL, completedAt DATETIME(6) NOT NULL, assessmentDate DATE NOT NULL,
      status VARCHAR(32) NOT NULL, probability DOUBLE NULL, modelVersion VARCHAR(128) NULL,
      eligibleTaskCount INT UNSIGNED NOT NULL, openTasksMissingDeadline INT UNSIGNED NOT NULL, taskCount INT UNSIGNED NOT NULL,
      snapshotBytes MEDIUMBLOB NOT NULL, snapshotFingerprint BINARY(32) NOT NULL,
      snapshotSchemaVersion VARCHAR(64) NOT NULL, inputPolicyVersion VARCHAR(64) NOT NULL,
      scoringIdentity VARCHAR(192) NULL, featureSchemaVersion VARCHAR(64) NULL, xaiSchemaVersion VARCHAR(64) NULL,
      featureValues JSON NULL, featureProvenance VARCHAR(32) NULL, explanation JSON NULL,
      UNIQUE KEY UQ_risk_assessment_request (projectId,actorAccountId,requestKey),
      INDEX IDX_risk_assessment_latest (projectId,capturedAt,id),
      CONSTRAINT FK_risk_assessment_project FOREIGN KEY (projectId) REFERENCES projects(id) ON DELETE RESTRICT ON UPDATE RESTRICT,
      CONSTRAINT FK_risk_assessment_actor FOREIGN KEY (actorAccountId) REFERENCES user_accounts(id) ON DELETE RESTRICT ON UPDATE RESTRICT,
      CONSTRAINT CK_risk_assessment_counts CHECK (eligibleTaskCount + openTasksMissingDeadline <= taskCount AND taskCount <= 10000),
      CONSTRAINT CK_risk_assessment_status CHECK (
        (status='scored' AND probability IS NOT NULL AND probability BETWEEN 0 AND 1 AND modelVersion IS NOT NULL
          AND CHAR_LENGTH(TRIM(modelVersion)) > 0 AND eligibleTaskCount > 0 AND openTasksMissingDeadline=0)
        OR (probability IS NULL AND modelVersion IS NULL AND explanation IS NULL AND featureValues IS NULL
          AND ((status='missing_deadlines' AND openTasksMissingDeadline > 0)
          OR (status='no_tasks_due_in_window' AND eligibleTaskCount=0 AND openTasksMissingDeadline=0))))
    ) ENGINE=InnoDB`);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE risk_assessments');
  }
}
