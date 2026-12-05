import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import type { QueryRunner } from 'typeorm';

export async function hashAvailabilityBackup(path: string): Promise<string> {
  const digest = createHash('sha256');
  for await (const chunk of createReadStream(path)) digest.update(chunk as Buffer);
  return digest.digest('hex');
}

/** Digest of the baseline business tables, including binary assessment evidence. */
export async function legacyAvailabilityDigest(runner: QueryRunner): Promise<string> {
  const tables = await runner.query(`SELECT TABLE_NAME AS name FROM information_schema.TABLES
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_TYPE = 'BASE TABLE'
      AND TABLE_NAME NOT IN ('employee_availability', 'migrations') ORDER BY TABLE_NAME`) as { name: string }[];
  const digest = createHash('sha256');
  for (const { name } of tables) {
    if (!/^[a-z0-9_]+$/.test(name)) throw new Error('Unexpected table in the Availability rollback schema.');
    const rows = await runner.query(`SELECT * FROM \`${name}\``) as Record<string, unknown>[];
    const rowDigests = rows.map((row) => createHash('sha256').update(JSON.stringify(row)).digest('hex')).sort();
    digest.update(JSON.stringify([name, rowDigests]));
  }
  return digest.digest('hex');
}
