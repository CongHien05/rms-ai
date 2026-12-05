import type { MigrationInterface, QueryRunner } from 'typeorm';
import { isStoredWeekStart } from '../../employees/availability-week.js';
import { decimalFromNumber, decimalText, exactHoursMaxLength, parseDecimalHours } from '../../employees/decimal-hours.js';
import { hashAvailabilityBackup, legacyAvailabilityDigest } from '../availability-rollback-digest.js';

const migrationName = 'AddWeeklyEmployeeAvailability1791290000000';
const canonicalHours = '^[1-9]([0-9]*[1-9])?e(0|-?([1-9][0-9]?|[12][0-9]{2})|30[0-8]|-3(0[0-9]|1[0-9]|2[0-4]))$';

type Declaration = { employeeId: string; weekStart: string; declaredHoursExact: string };
type ImportedDeclaration = Declaration & { revision: number };

async function legacyDeclarations(runner: QueryRunner, lock = false): Promise<Declaration[]> {
  const source = await runner.query(`SELECT id, DATE_FORMAT(availabilityWeekStart, '%Y-%m-%d') AS weekStart,
    availableHours AS hours FROM employees ORDER BY id${lock ? ' FOR UPDATE' : ''}`) as
    { id: string; weekStart: string | null; hours: number | null }[];
  return source.flatMap(({ id, weekStart, hours }) => {
    if (weekStart === null && hours === null) return [];
    if (!weekStart || !isStoredWeekStart(weekStart) || typeof hours !== 'number' || !Number.isFinite(hours) || hours < 0) {
      throw new Error(`Invalid legacy Availability pair for Employee ${id}.`);
    }
    const declaredHoursExact = decimalText(decimalFromNumber(hours));
    const exact = parseDecimalHours(declaredHoursExact);
    if (!exact || Number(declaredHoursExact) !== hours || decimalText(exact) !== declaredHoursExact) {
      throw new Error(`Legacy Availability cannot round-trip for Employee ${id}.`);
    }
    return [{ employeeId: id, weekStart, declaredHoursExact }];
  });
}

async function assertBackfillParity(runner: QueryRunner, expected: Declaration[]): Promise<void> {
  const imported = await runner.query(`SELECT employeeId, DATE_FORMAT(weekStart, '%Y-%m-%d') AS weekStart,
    declaredHoursExact, revision FROM employee_availability ORDER BY employeeId, weekStart`) as ImportedDeclaration[];
  if (imported.length !== expected.length || imported.some((row, index) => {
    const original = expected[index];
    return row.revision !== 1 || row.employeeId !== original.employeeId ||
      row.weekStart !== original.weekStart || row.declaredHoursExact !== original.declaredHoursExact;
  })) throw new Error('Weekly Availability differs from the original legacy pairs.');
}

async function assertLedger(runner: QueryRunner, applied: boolean): Promise<void> {
  const expected = runner.connection.migrations.map((entry) => entry.name ?? entry.constructor.name)
    .filter((name) => Number(name.slice(-13)) < 1791290000000);
  const rows = await runner.query('SELECT name, timestamp FROM migrations ORDER BY id') as { name: string; timestamp: string | number }[];
  const names = applied ? [...expected, migrationName] : expected;
  if (expected.length !== 10 || rows.length !== names.length || rows.some((row, index) =>
    row.name !== names[index] || Number(row.timestamp) !== Number(row.name.slice(-13)))) {
    throw new Error('Unexpected Availability migration ledger.');
  }
}

export class AddWeeklyEmployeeAvailability1791290000000 implements MigrationInterface {
  transaction = false;

  async up(runner: QueryRunner): Promise<void> {
    await assertLedger(runner, false);
    const [parent] = await runner.query(`SELECT c.COLUMN_TYPE AS columnType,
      c.CHARACTER_SET_NAME AS charset, c.COLLATION_NAME AS collation, t.ENGINE AS engine, VERSION() AS version
      FROM information_schema.COLUMNS c JOIN information_schema.TABLES t USING (TABLE_SCHEMA, TABLE_NAME)
      WHERE c.TABLE_SCHEMA=DATABASE() AND c.TABLE_NAME='employees' AND c.COLUMN_NAME='id'`) as
      { columnType: string; charset: string; collation: string; engine: string; version: string }[];
    const identifier = /^[a-z0-9_]+$/i;
    if (parent?.columnType !== 'varchar(36)' || parent.engine !== 'InnoDB' || !parent.version.includes('MariaDB') ||
        !identifier.test(parent.charset ?? '') || !identifier.test(parent.collation ?? '')) {
      throw new Error('Unexpected employees.id schema for Weekly Availability.');
    }
    if (await runner.hasTable('employee_availability')) {
      throw new Error('Weekly Availability table already exists without its ledger entry. Restore the verified backup before retry.');
    }
    const preflight = await legacyDeclarations(runner);
    // MariaDB DDL commits implicitly. Keep backfill and parity checks in their own transaction.
    await runner.query(`CREATE TABLE employee_availability (
      employeeId VARCHAR(36) CHARACTER SET ${parent.charset} COLLATE ${parent.collation} NOT NULL,
      weekStart DATE NOT NULL,
      declaredHoursExact VARCHAR(${exactHoursMaxLength}) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
      revision INT UNSIGNED NOT NULL DEFAULT 1,
      updatedAt DATETIME(6) NOT NULL DEFAULT UTC_TIMESTAMP(6),
      PRIMARY KEY (employeeId, weekStart),
      INDEX IDX_employee_availability_week (weekStart, employeeId),
      CONSTRAINT FK_employee_availability_employee FOREIGN KEY (employeeId) REFERENCES employees(id) ON DELETE RESTRICT ON UPDATE RESTRICT,
      CONSTRAINT CK_employee_availability_week CHECK (weekStart >= '1000-01-01' AND WEEKDAY(weekStart) IS NOT NULL AND WEEKDAY(weekStart) = 0),
      CONSTRAINT CK_employee_availability_hours CHECK (
        BINARY declaredHoursExact = '0' OR (declaredHoursExact REGEXP '${canonicalHours}' AND RIGHT(declaredHoursExact, 1) REGEXP '[0-9]')),
      CONSTRAINT CK_employee_availability_revision CHECK (revision > 0)
    ) ENGINE=InnoDB`);
    await runner.startTransaction('REPEATABLE READ');
    try {
      const source = await legacyDeclarations(runner, true);
      if (JSON.stringify(source) !== JSON.stringify(preflight)) throw new Error('Legacy Availability changed after preflight. Restore before retry.');
      for (let start = 0; start < source.length; start += 250) {
        const batch = source.slice(start, start + 250);
        await runner.query(`INSERT INTO employee_availability (employeeId, weekStart, declaredHoursExact)
          VALUES ${batch.map(() => '(?, ?, ?)').join(', ')}`,
        batch.flatMap(({ employeeId, weekStart, declaredHoursExact }) => [employeeId, weekStart, declaredHoursExact]));
      }
      await assertBackfillParity(runner, source);
      await runner.commitTransaction();
    } catch (error) {
      if (runner.isTransactionActive) await runner.rollbackTransaction();
      throw error;
    }
  }

  async down(runner: QueryRunner): Promise<void> {
    await assertLedger(runner, true);
    const { RMS012_ROLLBACK_BACKUP: backup, RMS012_ROLLBACK_BACKUP_SHA256: backupDigest,
      RMS012_ROLLBACK_LEGACY_SHA256: legacyDigest } = process.env;
    if (!backup || !legacyDigest || !backupDigest || !/^[a-f0-9]{64}$/.test(backupDigest) ||
        await hashAvailabilityBackup(backup) !== backupDigest) {
      throw new Error('Availability rollback requires a verified baseline backup and a pre-cutover table digest.');
    }
    // Run with all writers stopped. DROP and the ledger update are separate implicit-commit operations.
    await assertBackfillParity(runner, await legacyDeclarations(runner));
    if (await legacyAvailabilityDigest(runner) !== legacyDigest) {
      throw new Error('Baseline data has changed since cutover. Keep Weekly Availability and reconcile from backup.');
    }
    await runner.query('DROP TABLE employee_availability');
  }
}
