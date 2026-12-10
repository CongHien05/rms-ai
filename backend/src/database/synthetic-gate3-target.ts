import { realpath } from 'node:fs/promises';
import type { DataSource, EntityManager } from 'typeorm';
import { closedLoopDemo } from '../projects/ai-task-origin.js';

export async function verifySyntheticGate3Target(manager: EntityManager, options: DataSource['options']) {
  const expected = process.env.RECOMMENDATION_GATE3_DATADIR;
  if (!closedLoopDemo(options) || !expected) {
    throw new Error('Gate 3 requires an explicit isolated synthetic demo target and datadir.');
  }
  const [target] = await manager.query(
    'SELECT DATABASE() AS name, @@port AS port, @@datadir AS datadir, VERSION() AS version',
  ) as { name: string; port: string | number; datadir: string; version: string }[];
  if (!target || !target.version.includes('MariaDB') || !('port' in options) || Number(target.port) !== options.port ||
      target.name !== process.env.RECOMMENDATION_DEMO_SCHEMA ||
      await realpath(target.datadir) !== await realpath(expected)) {
    throw new Error('Gate 3 database identity did not match the approved target.');
  }
}
