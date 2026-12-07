import assert from 'node:assert/strict'
import test from 'node:test'
import { devProfilePath, readDevProfile } from '../src/dev-workspace/dev-profile.ts'
import { devTaskTransitions, formatDevTasksCountLabel, readDevTasks } from '../src/dev-workspace/dev-tasks.ts'

test('reads only the personal endpoint and displays the issued profile and skills', () => {
  assert.equal(devProfilePath, '/api/auth/me/employee')
  assert.deepEqual(readDevProfile({
    employee: { id: 'fixture-id', displayName: 'Fixture DEV A', availableHours: 4 },
    skills: [{ id: 'fixture-skill', name: 'Fixture skill' }],
    workContext: { status: 'unavailable' },
  }), {
    employee: { id: 'fixture-id', displayName: 'Fixture DEV A' },
    skills: [{ id: 'fixture-skill', name: 'Fixture skill' }],
    workContext: { status: 'unavailable' },
  })
})

test('rejects a missing identity or a work context outside the approved milestone', () => {
  const base = { employee: { id: 'fixture-id', displayName: 'Fixture DEV' }, skills: [] }
  assert.throws(() => readDevProfile({ ...base, employee: null, workContext: { status: 'unavailable' } }))
  assert.throws(() => readDevProfile({ ...base, workContext: { status: 'assigned', tasks: [] } }))
})

test('reads DEV Task context separately, retaining only the scoped fields and numeric revision', () => {
  const task = { id: 'task1', title: 'Task 1', status: 'BLOCKED', dueDate: null,
    workflowRevision: 3, projectName: 'Project', sprintName: 'Sprint' }
  const page = { hasMore: false, items: [task], counts: { total: 1, todo: 0, inProgress: 0, blocked: 1, done: 0 } }
  assert.deepEqual(readDevTasks({ ...page, items: [{ ...task, estimatedHours: 1 }] }), page)
  assert.throws(() => readDevTasks({ ...page, items: [{ ...task, workflowRevision: '3' }] }))
  assert.throws(() => readDevTasks({ ...page, items: [{ ...task, status: 'CLOSED' }] }))
})

test('only offers the approved status transitions in the DEV workspace', () => {
  assert.deepEqual(devTaskTransitions, {
    TODO: ['IN_PROGRESS', 'BLOCKED'], IN_PROGRESS: ['TODO', 'BLOCKED', 'DONE'], BLOCKED: ['TODO', 'IN_PROGRESS'], DONE: [],
  })
})

test('formats DEV tasks count clearly across paginated and filtered views without ambiguous 2 / 20 fractions', () => {
  assert.equal(
    formatDevTasksCountLabel({
      offset: 0,
      pageItemCount: 20,
      filteredCount: 20,
      totalCount: 23,
      hasMore: true,
      hasFilter: false,
    }),
    'Trang 1: 1–20 / 23 công việc',
  )
  assert.equal(
    formatDevTasksCountLabel({
      offset: 0,
      pageItemCount: 20,
      filteredCount: 2,
      totalCount: 23,
      hasMore: true,
      hasFilter: true,
    }),
    'Khớp 2 trên trang 1 (1–20 / 23)',
  )
  assert.equal(
    formatDevTasksCountLabel({
      offset: 20,
      pageItemCount: 3,
      filteredCount: 3,
      totalCount: 23,
      hasMore: false,
      hasFilter: false,
    }),
    'Trang 2: 21–23 / 23 công việc',
  )
  assert.equal(
    formatDevTasksCountLabel({
      offset: 0,
      pageItemCount: 12,
      filteredCount: 2,
      totalCount: 12,
      hasMore: false,
      hasFilter: true,
    }),
    'Khớp 2 / 12 công việc',
  )
})
