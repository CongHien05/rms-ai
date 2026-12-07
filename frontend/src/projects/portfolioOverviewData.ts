import { percent, readFreshness, readRiskItem, record, isTimestamp } from './riskHistory.ts'

export const portfolioStatuses = {
  TODO: { label: 'Chưa làm', color: '#64748B', tone: 'neutral' as const },
  IN_PROGRESS: { label: 'Đang làm', color: '#2563EB', tone: 'info' as const },
  BLOCKED: { label: 'Bị chặn', color: '#D97706', tone: 'warning' as const },
  DONE: { label: 'Hoàn thành', color: '#16A34A', tone: 'success' as const },
} as const

function count(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
}

function readCompletion(value: unknown) {
  const data = record(value)
  if (
    !data ||
    !count(data.doneCount) ||
    !count(data.totalTaskCount) ||
    !(data.ratio === null || (typeof data.ratio === 'number' && data.ratio >= 0 && data.ratio <= 1))
  ) {
    return null
  }
  return {
    doneCount: data.doneCount,
    totalTaskCount: data.totalTaskCount,
    ratio: data.ratio,
    text:
      data.ratio === null
        ? 'Chưa có Task (0/0)'
        : `${percent.format(data.ratio)} (${data.doneCount}/${data.totalTaskCount})`,
  }
}

export type PortfolioItem = {
  id: string
  name: string
  sprintCount: number
  taskCount: number
  freshness: NonNullable<ReturnType<typeof readFreshness>>
  completion: NonNullable<ReturnType<typeof readCompletion>>
  latest: ReturnType<typeof readRiskItem>
}

export function readPortfolio(value: unknown) {
  const raw = record(value)
  const totals = record(raw?.totals)
  const byStatus = record(totals?.tasksByStatus)
  const progress = readCompletion(totals?.completion)
  const totalKeys = [
    'projectCount',
    'sprintCount',
    'taskCount',
    'neverAssessedProjectCount',
    'needsReassessmentProjectCount',
    'unscoredProjectCount',
    'unknownFreshnessProjectCount',
  ] as const

  if (
    !raw ||
    !totals ||
    !byStatus ||
    !progress ||
    !isTimestamp(raw.asOf) ||
    !totalKeys.every(key => count(totals[key])) ||
    !Object.keys(portfolioStatuses).every(key => count(byStatus[key])) ||
    !Array.isArray(raw.items) ||
    !(raw.nextCursor === null || typeof raw.nextCursor === 'string')
  ) {
    return null
  }

  const projects: PortfolioItem[] = []
  for (const item of raw.items) {
    const row = record(item)
    if (
      !row ||
      typeof row.projectId !== 'string' ||
      typeof row.name !== 'string' ||
      !count(row.sprintCount) ||
      !count(row.taskCount)
    ) {
      return null
    }
    const freshness = readFreshness(row.freshness)
    const completion = readCompletion(row.completion)
    const latest = readRiskItem(row.latestAssessment, row.projectId)
    if (!freshness || !completion || (row.latestAssessment !== null && !latest)) return null
    projects.push({
      id: row.projectId,
      name: row.name,
      sprintCount: row.sprintCount,
      taskCount: row.taskCount,
      freshness,
      completion,
      latest,
    })
  }

  return {
    asOf: raw.asOf,
    next: raw.nextCursor,
    totals: totals as Record<(typeof totalKeys)[number], number>,
    byStatus: byStatus as Record<keyof typeof portfolioStatuses, number>,
    progress,
    projects,
  }
}
