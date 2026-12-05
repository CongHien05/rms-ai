import { describe, expect, it } from 'vitest';
import { createDemoFixture, validateDemoTarget } from './seed-mvp-demo.js';
import { TaskStatus } from '../tasks/task-status.enum.js';

const schema = 'rms_ai_demo_007_spec';

describe('MVP demo seed', () => {
  it.each(['rms_ai', 'rms_ai_demo_007_', 'rms_ai_demo_007_bad-name'])('rejects unsafe schema %s', (name) => {
    expect(() => validateDemoTarget(name, '127.0.0.1', name)).toThrow();
  });

  it('requires the configured schema and a loopback host', () => {
    expect(() => validateDemoTarget(schema, '127.0.0.1', 'other_database')).toThrow();
    expect(() => validateDemoTarget(schema, '192.0.2.10', schema)).toThrow();
    expect(validateDemoTarget(schema, '127.0.0.1', schema)).toBe(schema);
  });

  it('is stable per schema and date and changes at the Vietnam week boundary', () => {
    const before = new Date('2026-12-06T16:59:59.000Z');
    const after = new Date('2026-12-06T17:00:00.000Z');
    const sunday = createDemoFixture(schema, before);
    const monday = createDemoFixture(schema, after);
    expect(createDemoFixture(schema, before)).toEqual(sunday);
    expect([sunday.assessmentDate, sunday.weekStart]).toEqual(['2026-12-06', '2026-11-30']);
    expect([monday.assessmentDate, monday.weekStart]).toEqual(['2026-12-07', '2026-12-07']);
    expect(sunday.rows.projects[0].id).not.toEqual(monday.rows.projects[0].id);
    expect(createDemoFixture('rms_ai_demo_007_other', before).rows.projects[0].id)
      .not.toEqual(sunday.rows.projects[0].id);
    expect(monday.rows.tasks.map(({ status, dueDate }) => [status, dueDate])).toEqual([
      [TaskStatus.BLOCKED, '2026-12-14'],
      [TaskStatus.DONE, '2026-12-15'],
      [TaskStatus.TODO, null],
      [TaskStatus.TODO, '2026-12-15'],
    ]);
    expect(monday.rows.employee_availability).toEqual([
      { employeeId: monday.rows.employees[0].id, weekStart: '2026-12-07', declaredHoursExact: '2e1', revision: 1 },
      { employeeId: monday.rows.employees[0].id, weekStart: '2026-12-14', declaredHoursExact: '1e1', revision: 1 },
    ]);
    expect(monday.rows.user_accounts.filter((account) => account.employeeId !== null)).toEqual([
      expect.objectContaining({ role: 'DEV', employeeId: monday.rows.employees[0].id }),
    ]);
    expect(monday.rows.projects[3].pmAccountId).not.toEqual(monday.rows.projects[0].pmAccountId);
  });
});
