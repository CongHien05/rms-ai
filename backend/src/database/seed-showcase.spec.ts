import { describe, expect, it } from 'vitest';
import { createShowcaseFixture, validateShowcaseTarget } from './seed-showcase.js';

describe('showcase 008 fixture', () => {
  it('requires an isolated loopback schema matching the explicit target', () => {
    const schema = 'rms_ai_showcase_008_demo';
    expect(() => validateShowcaseTarget(schema, '127.0.0.1', schema)).not.toThrow();
    expect(() => validateShowcaseTarget('rms_ai_demo_007_demo', '127.0.0.1', 'rms_ai_demo_007_demo')).toThrow();
    expect(() => validateShowcaseTarget(schema, '192.0.2.10', schema)).toThrow();
    expect(() => validateShowcaseTarget(schema, '127.0.0.1', 'rms_ai_showcase_008_other')).toThrow();
  });

  it('creates a varied Project workspace and multiple eligible candidates in the rehearsal week', () => {
    const { rows, assessmentDate, weekStart } = createShowcaseFixture(new Date('2026-12-05T09:00:00Z'));
    const [main] = rows.projects;
    const sprints = rows.sprints.filter(sprint => sprint.projectId === main.id);
    const tasks = rows.tasks.filter(task => sprints.some(sprint => sprint.id === task.sprintId));
    expect([rows.projects.length, sprints.length, tasks.length, rows.employees.length, rows.skills.length]).toEqual([7, 3, 15, 12, 10]);
    expect(new Set(tasks.map(task => task.status))).toEqual(new Set(['TODO', 'IN_PROGRESS', 'BLOCKED', 'DONE']));
    expect(tasks.some(task => task.status === 'BLOCKED' && task.dueDate > assessmentDate && task.dueDate <= '2026-12-12')).toBe(true);
    const payment = rows.skills.find(skill => skill.name === 'Thanh toán');
    const declarations = rows.employee_availability.filter(row => row.weekStart === weekStart);
    const candidates = declarations.filter(row => Number(row.declaredHoursExact) > 0 &&
      rows.employee_skills.some(link => link.skillId === payment?.id && link.employeeId === row.employeeId));
    expect(candidates).toHaveLength(3);
    expect(declarations.some(row => row.declaredHoursExact === '0')).toBe(true);
    expect(rows.employees.some(employee => !declarations.some(row => row.employeeId === employee.id))).toBe(true);
    expect(rows.employee_availability.filter(row => row.weekStart !== weekStart)).toHaveLength(3);
  });
});
