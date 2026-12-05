import 'reflect-metadata';
import { randomUUID } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { DataSource } from 'typeorm';
import { PasswordHasher, passwordLengthAllowed } from '../auth/password.js';
import type { AccountRole } from '../auth/user-account.entity.js';
import { getAvailabilityWeek, shiftAvailabilityDate } from '../employees/availability-week.js';
import { decimalFromNumber, decimalText } from '../employees/decimal-hours.js';
import { assessmentDateInVietnam } from '../projects/project-risk.service.js';
import { TaskStatus } from '../tasks/task-status.enum.js';
import { createDataSourceOptions } from './database.config.js';

class ShowcaseSeedError extends Error {}

const accounts: readonly (readonly [string, AccountRole])[] = [
  ['pm', 'PM'], ['pm-other', 'PM'], ['hr', 'HR'], ['dev', 'DEV'],
];
const credentials = [
  'SHOWCASE_PM_PASSWORD', 'SHOWCASE_OTHER_PM_PASSWORD', 'SHOWCASE_HR_PASSWORD', 'SHOWCASE_DEV_PASSWORD',
];

export function validateShowcaseTarget(schema: string, host: string, configuredSchema: string) {
  if (!/^rms_ai_showcase_008_[a-z0-9_]{1,32}$/.test(schema) || schema !== configuredSchema ||
    !['127.0.0.1', 'localhost', '::1'].includes(host)) {
    throw new ShowcaseSeedError('Chỉ seed schema rms_ai_showcase_008_* được chỉ định trên instance loopback.');
  }
}

export function createShowcaseFixture(now: Date) {
  const assessmentDate = assessmentDateInVietnam(now);
  const { weekStart } = getAvailabilityWeek(now);
  const skills = [
    'Thanh toán', 'Kiểm thử CI', 'TypeScript', 'React', 'NestJS',
    'Thiết kế API', 'MySQL', 'Hạ tầng đám mây', 'Trải nghiệm người dùng', 'Quan sát hệ thống',
  ].map(name => ({ id: randomUUID(), name }));
  const roster: readonly (readonly [string, number | null, readonly number[]])[] = [
    ['Nguyễn Minh Anh', 24, [0, 1, 4, 5]],
    ['Trần Gia Huy', 18, [0, 4, 6]],
    ['Lê Phương Linh', 16, [0, 1, 2]],
    ['Phạm Quang Hưng', 12, [1, 5, 9]],
    ['Đỗ Thảo Vy', 20, [2, 3, 8]],
    ['Hoàng Đức An', 10, [3, 7, 9]],
    ['Vũ Ngọc Hà', 8, [3, 8]],
    ['Ngô Hải Nam', 15, [5, 6, 7]],
    ['Bùi Khánh Chi', 12, [1, 6, 9]],
    ['Đặng Thu Trang', 6, [2, 3, 8]],
    ['Trịnh Thành Long', 0, [0, 5, 9]],
    ['Đinh Bảo Ngọc', null, [1, 8]],
  ];
  const employees = roster.map(([displayName]) => ({ id: randomUUID(), displayName }));
  const employee_availability = roster.flatMap(([, hours], index) => {
    const employeeId = employees[index].id;
    if (hours === null) return [];
    const weeks = [{ weekStart, hours }];
    if (index === 1 || index === 2) weeks.push({ weekStart: shiftAvailabilityDate(weekStart, 7), hours: hours - 4 });
    if (index === 1) weeks.push({ weekStart: shiftAvailabilityDate(weekStart, 14), hours: 8 });
    return weeks.map((week) => ({ employeeId, weekStart: week.weekStart, declaredHoursExact: decimalText(decimalFromNumber(week.hours)), revision: 1 }));
  });
  const employee_skills = roster.flatMap(([, , assigned], index) => assigned.map(skill => ({
    employeeId: employees[index].id, skillId: skills[skill].id,
  })));
  const user_accounts = accounts.map(([handle, role]) => ({
    id: randomUUID(), email: `${handle}@showcase.rms-ai.invalid`, role,
    employeeId: role === 'DEV' ? employees[0].id : null, disabledAt: null,
  }));
  const projects = [
    'Hệ thống cổng thanh toán', 'Cổng hỗ trợ khách hàng', 'Kho dữ liệu vận hành',
    'Ứng dụng quản lý hợp đồng', 'Nền tảng tra cứu đơn hàng', 'Cổng đối tác bán lẻ',
    'Dịch vụ thông báo nội bộ',
  ].map((name, index) => ({ id: randomUUID(), name, pmAccountId: user_accounts[index === 6 ? 1 : 0].id }));
  const mainSprintIds = Array.from({ length: 3 }, () => randomUUID()).sort();
  const sprints = [
    'Ổn định luồng thanh toán', 'Đối soát và hoàn tiền', 'Chuẩn bị triển khai',
  ].map((name, index) => ({ id: mainSprintIds[index], name, projectId: projects[0].id }));
  sprints.push(
    { id: randomUUID(), name: 'Tiếp nhận yêu cầu hỗ trợ', projectId: projects[1].id },
    { id: randomUUID(), name: 'Kiểm tra nguồn dữ liệu', projectId: projects[2].id },
  );

  const { TODO, IN_PROGRESS, BLOCKED, DONE } = TaskStatus;
  const taskGroups: readonly (readonly (readonly [string, TaskStatus, number, number])[])[] = [
    [
      ['Chuẩn bị dữ liệu kiểm thử', DONE, 1, 2],
      ['Ổn định kiểm thử giao dịch', BLOCKED, 3, 4.5],
      ['Xác minh callback cổng thanh toán', IN_PROGRESS, 4, 6],
      ['Hoàn thiện theo dõi giao dịch lỗi', TODO, 6, 8],
      ['Kiểm tra giao diện xác nhận', DONE, 2, 3.5],
    ], [
      ['Viết đặc tả đối soát cuối ngày', DONE, 3, 5],
      ['Kiểm thử hoàn tiền một phần', IN_PROGRESS, 7, 7.5],
      ['Đối chiếu báo cáo với ngân hàng', BLOCKED, 7, 6],
      ['Tối ưu truy vấn đối soát', TODO, 9, 8],
      ['Bổ sung cảnh báo giao dịch lệch', TODO, 10, 5],
    ], [
      ['Xây dựng checklist triển khai', DONE, 5, 4],
      ['Chạy thử kế hoạch quay lui', IN_PROGRESS, 9, 4.5],
      ['Kiểm thử giới hạn giao dịch', TODO, 10, 6],
      ['Rà soát nhật ký kiểm toán', TODO, 11, 5],
      ['Soạn hướng dẫn vận hành', TODO, 12, 4],
    ], [
      ['Phân nhóm yêu cầu khách hàng', DONE, 2, 4],
      ['Kiểm thử bộ lọc phiếu hỗ trợ', IN_PROGRESS, 6, 6],
    ], [
      ['Đối chiếu mẫu dữ liệu nhập', TODO, 9, 3],
    ],
  ];
  const tasks = taskGroups.flatMap((group, index) => group.map(([title, status, days, estimatedHours]) => {
    const deadline = new Date(`${assessmentDate}T00:00:00Z`);
    deadline.setUTCDate(deadline.getUTCDate() + days);
    return { id: randomUUID(), sprintId: sprints[index].id, title, status, estimatedHours,
      dueDate: deadline.toISOString().slice(0, 10) };
  }));
  return { assessmentDate, weekStart, rows: { employees, employee_availability, skills, employee_skills, user_accounts, projects, sprints, tasks } };
}

async function seedShowcase(schema: string, passwords: string[]) {
  validateShowcaseTarget(schema, process.env.DB_HOST ?? '', process.env.DB_DATABASE ?? '');
  const db = await new DataSource(createDataSourceOptions()).initialize();
  const runner = db.createQueryRunner();
  let locked = false;
  try {
    const [identity] = await runner.query('SELECT DATABASE() AS schemaName');
    if (identity?.schemaName !== schema) throw new ShowcaseSeedError('Kết nối chưa vào đúng schema showcase.');
    const [lock] = await runner.query('SELECT GET_LOCK(?, 10) AS acquired', [schema]);
    locked = Number(lock?.acquired) === 1;
    if (!locked) throw new ShowcaseSeedError('Schema showcase đang được khởi tạo.');

    const applied: { name: string }[] = await runner.query('SELECT name FROM migrations');
    const expected = db.migrations.map(migration => migration.name ?? migration.constructor.name);
    if (applied.length !== expected.length || expected.some(name => !applied.some(row => row.name === name))) {
      throw new ShowcaseSeedError('Chạy đủ migration hiện hành cho schema showcase.');
    }

    const { rows, assessmentDate, weekStart } = createShowcaseFixture(new Date());
    const hashes = await Promise.all(passwords.map(password => new PasswordHasher().hash(password)));
    await runner.startTransaction('SERIALIZABLE');
    for (const entity of db.entityMetadatas) {
      if (await runner.manager.getRepository(entity.target).exists()) {
        throw new ShowcaseSeedError('Schema đã có dữ liệu. Hãy dùng schema showcase mới.');
      }
    }
    for (const [table, entries] of Object.entries({
      ...rows, user_accounts: rows.user_accounts.map((account, index) => ({ ...account, passwordHash: hashes[index] })),
    })) {
      await runner.manager.getRepository(table).insert(entries);
    }
    await runner.commitTransaction();
    return {
      schema, assessmentDate, weekStart, projectId: rows.projects[0].id,
      counts: Object.fromEntries(Object.entries(rows).map(([table, entries]) => [table, entries.length])),
    };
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

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  try {
    const [flag, schema, ...rest] = process.argv.slice(2);
    if (flag !== '--schema' || !schema || rest.length) {
      throw new ShowcaseSeedError('Dùng node --env-file=<tệp local> dist/database/seed-showcase.js --schema <schema showcase>.');
    }
    const passwords = credentials.map(key => process.env[key] ?? '');
    if (!passwords.every(password => passwordLengthAllowed(password, 15))) {
      throw new ShowcaseSeedError('Cần cấp bốn mật khẩu SHOWCASE_* hợp lệ qua cấu hình local.');
    }
    console.log(JSON.stringify(await seedShowcase(schema, passwords)));
  } catch (error) {
    console.error(error instanceof ShowcaseSeedError ? error.message : 'Seed showcase thất bại. Kiểm tra kết nối, quyền DB và migration.');
    process.exitCode = 1;
  }
}
