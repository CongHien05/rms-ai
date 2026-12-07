import type { TaskStatus } from '../projects/taskProgress.ts'

export const devTaskLabels: Record<TaskStatus, string> = {
  TODO: 'Chưa làm', IN_PROGRESS: 'Đang làm', BLOCKED: 'Bị chặn', DONE: 'Hoàn thành',
}
export const devTaskTransitions: Record<TaskStatus, readonly TaskStatus[]> = {
  TODO: ['IN_PROGRESS', 'BLOCKED'], IN_PROGRESS: ['TODO', 'BLOCKED', 'DONE'],
  BLOCKED: ['TODO', 'IN_PROGRESS'], DONE: [],
}
export type DevTask = { id: string; title: string; status: TaskStatus; dueDate: string | null;
  workflowRevision: number; projectName: string; sprintName: string }
type Counts = { total: number; todo: number; inProgress: number; blocked: number; done: number }
type DevTasksPage = { items: DevTask[]; counts: Counts; hasMore: boolean }

function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Invalid DEV tasks response')
  return value as Record<string, unknown>
}

function count(value: unknown, max = Number.MAX_SAFE_INTEGER): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0 || value > max) throw new Error('Invalid DEV task count or revision')
  return value
}

export function formatDevTasksCountLabel({
  offset,
  pageSize = 20,
  pageItemCount,
  filteredCount,
  totalCount,
  hasMore,
  hasFilter,
}: {
  offset: number
  pageSize?: number
  pageItemCount: number
  filteredCount: number
  totalCount: number
  hasMore: boolean
  hasFilter: boolean
}): string {
  const isPaginated = offset > 0 || hasMore
  if (!isPaginated) {
    return hasFilter ? `Khớp ${filteredCount} / ${totalCount} công việc` : `${totalCount} công việc`
  }
  const pageNumber = Math.floor(offset / pageSize) + 1
  const rangeStart = offset + 1
  const rangeEnd = offset + pageItemCount
  if (!hasFilter) {
    return `Trang ${pageNumber}: ${rangeStart}–${rangeEnd} / ${totalCount} công việc`
  }
  return `Khớp ${filteredCount} trên trang ${pageNumber} (${rangeStart}–${rangeEnd} / ${totalCount})`
}

export function readDevTasks(value: unknown): DevTasksPage {
  const { items, counts, hasMore } = object(value)
  if (!Array.isArray(items) || typeof hasMore !== 'boolean') throw new Error('Invalid DEV tasks response')
  const totals = object(counts)
  return { hasMore, counts: { total: count(totals.total), todo: count(totals.todo), inProgress: count(totals.inProgress),
    blocked: count(totals.blocked), done: count(totals.done) }, items: items.map((item: unknown) => {
    const { id, title, status, dueDate, workflowRevision, projectName, sprintName } = object(item)
    if (typeof id !== 'string' || typeof title !== 'string' || typeof status !== 'string' || !Object.hasOwn(devTaskLabels, status) ||
      typeof projectName !== 'string' || typeof sprintName !== 'string' || (dueDate !== null && (typeof dueDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dueDate)))) {
      throw new Error('Invalid DEV task')
    }
    return { id, title, dueDate, status: status as TaskStatus, projectName, sprintName, workflowRevision: count(workflowRevision, 4_294_967_295) }
  }) }
}
