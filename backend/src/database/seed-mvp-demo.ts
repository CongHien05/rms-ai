import 'reflect-metadata';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { DataSource } from 'typeorm';
import { PasswordHasher, passwordLengthAllowed } from '../auth/password.js';
import type { AccountRole } from '../auth/user-account.entity.js';
import { getAvailabilityWeek, shiftAvailabilityDate } from '../employees/availability-week.js';
import { assessmentDateInVietnam } from '../projects/project-risk.service.js';
import { TaskStatus } from '../tasks/task-status.enum.js';
import { createDataSourceOptions } from './database.config.js';

const credentialNames = ['DEMO_PM_PASSWORD', 'DEMO_OTHER_PM_PASSWORD', 'DEMO_HR_PASSWORD', 'DEMO_DEV_PASSWORD'] as const;

class DemoSeedError extends Error {}

export function validateDemoTarget(schema: string, host: string, configuredSchema: string) {
  if (!/^rms_ai_demo_007_[a-z0-9_]{1,32}$/.test(schema) || schema !== configuredSchema ||
      !['127.0.0.1', 'localhost', '::1'].includes(host)) {
    throw new DemoSeedError('Đích seed phải là schema rms_ai_demo_007_* đã chỉ định trên instance loopback.');
  }
  return schema;
}

export function createDemoFixture(schema: string, now: Date) {
  const assessmentDate = assessmentDateInVietnam(now);
  const { weekStart } = getAvailabilityWeek(now);
  function id(key: string) {
    const hash = createHash('sha256').update(`${schema}/${assessmentDate}/${key}`).digest('hex');
    return `${hash.slice(0, 8)}-${hash.slice(8, 12)}-5${hash.slice(13, 16)}-8${hash.slice(17, 20)}-${hash.slice(20, 32)}`;
  }
  function dueIn(days: number) {
    const date = new Date(`${assessmentDate}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() + days);
    return date.toISOString().slice(0, 10);
  }

  const employees = [
    { id: id('employee-dev'), displayName: 'DEV Sao Mai' },
    { id: id('employee-missing'), displayName: 'Nhân sự chưa khai báo' },
  ];
  const skills = [
    { id: id('skill-payment'), name: 'Thanh toán' },
    { id: id('skill-test'), name: 'Kiểm thử CI' },
    { id: id('skill-no-candidate'), name: 'Đối soát chưa có người' },
  ];
  const accounts: ReadonlyArray<readonly [string, AccountRole, string | null]> = [
    ['pm', 'PM', null], ['pm-other', 'PM', null], ['hr', 'HR', null], ['dev', 'DEV', employees[0].id],
  ];
  const user_accounts = accounts.map(([name, role, employeeId]) => ({
    id: id(name), email: `${name}@demo.rms-ai.invalid`, role, employeeId, disabledAt: null,
  }));
  const happyId = id('happy');
  const missingId = id('missing');
  const emptyId = id('empty');
  const projects = [
    { id: happyId, name: '007 Cổng thanh toán', pmAccountId: user_accounts[0].id },
    { id: missingId, name: '007 Thiếu hạn', pmAccountId: user_accounts[0].id },
    { id: emptyId, name: '007 Cửa sổ rỗng', pmAccountId: user_accounts[0].id },
    { id: id('foreign'), name: '007 Dự án PM đối chứng', pmAccountId: user_accounts[1].id },
  ];
  const sprints = projects.map((project) => ({
    id: id(`sprint-${project.id}`), projectId: project.id, name: 'Sprint ổn định thanh toán',
  }));
  const tasks = [
    { id: id('blocked'), sprintId: sprints[0].id, title: 'Ổn định kiểm thử thanh toán', status: TaskStatus.BLOCKED, dueDate: dueIn(7), estimatedHours: 4.5 },
    { id: id('done'), sprintId: sprints[0].id, title: 'Chuẩn bị dữ liệu kiểm thử', status: TaskStatus.DONE, dueDate: dueIn(8), estimatedHours: 2 },
    { id: id('missing-task'), sprintId: sprints[1].id, title: 'Xác nhận hạn', status: TaskStatus.TODO, dueDate: null, estimatedHours: null },
    { id: id('outside-window'), sprintId: sprints[2].id, title: 'Đối soát sau kỳ demo', status: TaskStatus.TODO, dueDate: dueIn(8), estimatedHours: 3 },
  ];
  return {
    assessmentDate, weekStart,
    rows: {
      employees, skills,
      employee_availability: [
        { employeeId: employees[0].id, weekStart, declaredHoursExact: '2e1', revision: 1 },
        { employeeId: employees[0].id, weekStart: shiftAvailabilityDate(weekStart, 7), declaredHoursExact: '1e1', revision: 1 },
      ],
      employee_skills: skills.slice(0, 2).map((skill) => ({ employeeId: employees[0].id, skillId: skill.id })),
      user_accounts, projects, sprints, tasks,
    },
  };
}

async function seed(schema: string, passwords: string[]) {
  validateDemoTarget(schema, process.env.DB_HOST ?? '', process.env.DB_DATABASE ?? '');
  const db = await new DataSource(createDataSourceOptions()).initialize();
  const runner = db.createQueryRunner();
  let locked = false;
  try {
    const [identity] = await runner.query('SELECT DATABASE() AS schemaName');
    if (identity?.schemaName !== schema) throw new DemoSeedError('Kết nối không dùng schema demo đã yêu cầu.');
    const [lock] = await runner.query('SELECT GET_LOCK(?, 10) AS acquired', [schema]);
    locked = Number(lock?.acquired) === 1;
    if (!locked) throw new DemoSeedError('Schema demo đang được khởi tạo. Thử lại sau.');

    if (!await runner.hasTable('migrations')) throw new DemoSeedError('Chạy migration demo trước khi seed.');
    const applied: { name: string }[] = await runner.query('SELECT name FROM migrations');
    const expectedMigrations = db.migrations.map((migration) => migration.name ?? migration.constructor.name);
    if (applied.length !== expectedMigrations.length || expectedMigrations.some((name) => !applied.some((row) => row.name === name))) {
      throw new DemoSeedError('Migration schema demo chưa khớp phiên bản ứng dụng.');
    }

    const { assessmentDate, weekStart, rows } = createDemoFixture(schema, new Date());
    const entries = Object.entries(rows);
    const counts = Object.fromEntries(entries.map(([table, expected]) => [table, expected.length]));
    const hasher = new PasswordHasher();

    await runner.startTransaction('SERIALIZABLE');
    const current = await Promise.all(entries.map(async ([table, expected]) => {
      const columns = Object.keys(expected[0]);
      const select = Object.fromEntries(columns.map((column) => [column, true]));
      const stored = await runner.manager.getRepository(table).find({ select });
      return { expected, stored, columns };
    }));
    const empty = current.every(({ stored }) => stored.length === 0);
    if (!empty) {
      const matches = current.every(({ expected, stored, columns }) =>
        stored.length === expected.length && expected.every((row) =>
          stored.some((actual) => columns.every((column) => actual[column] === row[column as keyof typeof row])),
        ),
      );
      if (!matches) throw new DemoSeedError('Schema có dữ liệu ngoài fixture hoặc fixture khác ngày. Dùng schema demo mới.');
      for (const [index, account] of rows.user_accounts.entries()) {
        const actual = await runner.manager.getRepository('user_accounts').findOne({
          where: { id: account.id }, select: { id: true, passwordHash: true },
        });
        if (!await hasher.verify(passwords[index], actual?.passwordHash)) {
          throw new DemoSeedError('Mật khẩu demo không khớp tài khoản đã có. Giữ cấu hình cũ hoặc dùng schema demo mới.');
        }
      }
    } else {
      for (const [table, expected] of entries) {
        if (table === 'user_accounts') {
          for (const [index, account] of rows.user_accounts.entries()) {
            const passwordHash = await hasher.hash(passwords[index]);
            await runner.manager.getRepository(table).insert({ ...account, passwordHash });
          }
        } else {
          await runner.manager.getRepository(table).insert(expected);
        }
      }
    }
    await runner.commitTransaction();
    return { status: empty ? 'created' : 'unchanged', schema, assessmentDate, weekStart, counts };
  } finally {
    try {
      if (runner.isTransactionActive) await runner.rollbackTransaction();
      if (locked) await runner.query('SELECT RELEASE_LOCK(?)', [schema]);
    } finally {
      await runner.release();
      await db.destroy();
    }
  }
}

async function main() {
  const [flag, schema, ...rest] = process.argv.slice(2);
  if (flag !== '--schema' || !schema || rest.length) {
    throw new DemoSeedError('Dùng npm run seed:mvp:local -- --schema rms_ai_demo_007_<run>.');
  }
  const passwords = credentialNames.map((key) => process.env[key] ?? '');
  if (!passwords.every((password) => passwordLengthAllowed(password, 15))) {
    throw new DemoSeedError('Cấp đủ bốn mật khẩu demo hợp lệ qua file cấu hình local.');
  }
  console.log(JSON.stringify(await seed(schema, passwords)));
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  try {
    await main();
  } catch (error) {
    console.error(error instanceof DemoSeedError ? error.message : 'Seed demo thất bại. Kiểm kết nối, quyền DB và migration.');
    process.exitCode = 1;
  }
}
