type RiskFactor = { label: string; value: string; contribution: number }

export type RiskAssessment = {
  projectId: string
  assessmentDate: string
  eligibleTaskCount: number
  openTasksMissingDeadline: number
} & (
  | { status: 'scored'; probability: number; modelVersion: string; factors: RiskFactor[]; contributions?: RiskFactor[] }
  | { status: 'missing_deadlines' | 'no_tasks_due_in_window'; probability: null; modelVersion: null }
)

const featureNumber = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 })
export const featureLabels = {
  eligible_task_count: 'Số công việc mở đến hạn trong cửa sổ',
  blocked_task_count: 'Số công việc đang bị chặn',
  todo_task_count: 'Số công việc chưa làm',
  due_within_two_days_count: 'Số công việc đến hạn trong 2 ngày',
  mean_days_to_due: 'Số ngày trung bình còn lại đến hạn',
} as const
const features = Object.keys(featureLabels) as (keyof typeof featureLabels)[]

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

function isCount(value: unknown): value is number {
  return isFiniteNumber(value) && Number.isSafeInteger(value) && value >= 0
}

function isAssessmentDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(`${value}T00:00:00Z`)
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
}

function readContributions(explanation: unknown, probability: number): RiskFactor[] {
  if (!explanation || typeof explanation !== 'object') return []
  const { intercept, logit, contributions } = explanation as Record<string, unknown>
  if (!isFiniteNumber(intercept) || !isFiniteNumber(logit) ||
      !Array.isArray(contributions) || contributions.length !== features.length) return []

  const factors: RiskFactor[] = []
  let total = 0
  let correction = 0
  for (const [index, feature] of features.entries()) {
    const entry: unknown = contributions[index]
    if (!entry || typeof entry !== 'object') return []
    const { featureName, featureValue, contribution } = entry as Record<string, unknown>
    if (featureName !== feature || !isFiniteNumber(featureValue) || featureValue < 0 ||
        !isFiniteNumber(contribution)) return []

    // Keep the Python inference sum and the Backend's validation at the same precision.
    const next = total + contribution
    correction += Math.abs(total) >= Math.abs(contribution)
      ? (total - next) + contribution
      : (contribution - next) + total
    total = next

    const unit = feature === 'mean_days_to_due' ? ' ngày' : ''
    factors.push({ label: featureLabels[feature], value: featureNumber.format(featureValue) + unit, contribution })
  }

  const calculatedLogit = intercept + (total + correction)
  const odds = Math.exp(-Math.abs(logit))
  const calculatedProbability = (logit >= 0 ? 1 : odds) / (1 + odds)
  if (!Number.isFinite(calculatedLogit) || Math.abs(calculatedLogit - logit) > 1e-12 ||
      Math.abs(calculatedProbability - probability) > 1e-12) return []

  return factors
}

export function parseRiskAssessment(value: unknown, projectId: string): RiskAssessment | null {
  if (!value || typeof value !== 'object') return null
  const { projectId: receivedId, assessmentDate, eligibleTaskCount, openTasksMissingDeadline,
    status, probability, modelVersion, explanation } = value as Record<string, unknown>
  if (receivedId !== projectId || !isAssessmentDate(assessmentDate) ||
      !isCount(eligibleTaskCount) || !isCount(openTasksMissingDeadline)) return null

  const context = { projectId, assessmentDate, eligibleTaskCount, openTasksMissingDeadline }
  if (status === 'scored') {
    if (!isFiniteNumber(probability) || probability < 0 || probability > 1 ||
        typeof modelVersion !== 'string' || !modelVersion.trim() ||
        eligibleTaskCount === 0 || openTasksMissingDeadline !== 0) return null
    const contributions = modelVersion === 'synthetic-logreg-v1' ? readContributions(explanation, probability) : []
    const ranked = [...contributions].sort((first, second) => Math.abs(second.contribution) - Math.abs(first.contribution))
    const factors = [ranked.find(term => term.contribution > 0), ranked.find(term => term.contribution < 0)]
      .filter(term => term !== undefined)
    return { ...context, status, probability, modelVersion, factors,
      ...(contributions.length ? { contributions } : {}) }
  }

  if (probability !== null || modelVersion !== null) return null
  if ((status === 'missing_deadlines' && openTasksMissingDeadline > 0) ||
      (status === 'no_tasks_due_in_window' && eligibleTaskCount === 0 && openTasksMissingDeadline === 0)) {
    return { ...context, status, probability, modelVersion }
  }
  return null
}
