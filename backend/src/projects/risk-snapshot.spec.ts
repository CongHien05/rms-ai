import { describe, expect, it } from 'vitest';
import { TaskStatus as Status } from '../tasks/task-status.enum.js';
import { assessmentDateInVietnam, canonicalSnapshot, snapshotFeatures } from './risk-snapshot.js';

describe('persistent Risk snapshot', () => {
  it('sorts dates, retains multiplicity and hashes the exact bytes independently of input order', () => {
    const tasks = [{ status: Status.TODO, dueDate: '2026-12-08' }, { status: Status.BLOCKED, dueDate: null }];
    const first = canonicalSnapshot('project', '2026-12-06', [...tasks, tasks[0]]);
    const second = canonicalSnapshot('project', '2026-12-06', [tasks[0], ...tasks].reverse());
    expect(first.body).toBe('{"projectId":"project","assessmentDate":"2026-12-06","tasks":[{"status":"BLOCKED","dueDate":null},{"status":"TODO","dueDate":"2026-12-08"},{"status":"TODO","dueDate":"2026-12-08"}]}');
    expect(first.fingerprint.equals(second.fingerprint)).toBe(true);
    expect(first.fingerprint.equals(canonicalSnapshot('project', '2026-12-06', tasks).fingerprint)).toBe(false);
  });

  it('treats midnight in Vietnam as the date boundary', () => {
    expect(assessmentDateInVietnam(new Date('2026-12-05T16:59:59.999Z'))).toBe('2026-12-05');
    expect(assessmentDateInVietnam(new Date('2026-12-05T17:00:00.000Z'))).toBe('2026-12-06');
  });

  it('checks the returned core, including missing deadlines with eligible tasks', () => {
    const request = canonicalSnapshot('project', '2026-12-06', [
      { status: Status.TODO, dueDate: '2026-12-07' }, { status: Status.BLOCKED, dueDate: null },
    ]).request;
    const unscored = { projectId: 'project', eligibleTaskCount: 1, openTasksMissingDeadline: 1,
      status: 'missing_deadlines' as const, probability: null, modelVersion: null };
    expect(snapshotFeatures(request, unscored)).toMatchObject({ featureValues: null, explanation: null });
    expect(() => snapshotFeatures(request, { ...unscored, eligibleTaskCount: 0 })).toThrow('không khớp');
  });
});
