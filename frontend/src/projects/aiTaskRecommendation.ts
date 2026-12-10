export const demoLabel = 'PROPOSED DEMO — SYNTHETIC DATA'
export const featureLabels = {
  estimatedHours: 'Giờ ước lượng',
  daysUntilDeadline: 'Số ngày đến hạn',
  remainingHours: 'Quỹ giờ chưa phân bổ',
  workloadRatio: 'Tỷ lệ giờ đã phân bổ',
  activeTaskCount: 'Task đang mở',
} as const

type Scope = { projectId: string; taskId: string; taskRevision: number; skillId: string; requestId: string }
type Explanation = {
  kind: 'MEAN_TREE_PATH'; basis: 'RAW_PROBABILITY'; baseValue: number; rawValue: number;
  factors: { feature: keyof typeof featureLabels; contribution: number }[];
}
type CandidateBase = {
  employeeId: string; displayName: string; remainingHoursExact: string;
  workloadRatio: number; activeTaskCount: number | null;
  selectionReceipt: string | null; expiresAt: string | null;
}
export type Candidate = CandidateBase & (
  { source: 'ML'; score: number; explanation: Explanation } |
  { source: 'RULE_BASED'; score: null }
)
const outcomes = ['ML_RANKED', 'RULE_BASED_FALLBACK', 'NO_ELIGIBLE_CANDIDATE', 'CANDIDATE_LIMIT'] as const
export type Recommendation = {
  outcome: typeof outcomes[number]; candidates: Candidate[];
  model: { modelVersion: string; datasetVersion: string; provenanceId: string } | null;
  eligibleCount: number; unscoredCount: number; exclusions: Record<string, number>;
  capturedAt: string; observedDate: string; weekStart: string; estimatedHoursExact: string;
}

function record(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}
function count(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0
}
function unit(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 1
}
function hours(value: unknown): value is string {
  return typeof value === 'string' && value.length <= 672 && /^[1-9](?:\d*[1-9])?e(?:0|-?[1-9]\d{0,2})$/.test(value) &&
    Number(value) > 0 && Number(value) <= 168
}
function localDay(value: unknown): value is string {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    Number.isFinite(Date.parse(value + 'T00:00:00+07:00'))
}
function explanation(value: unknown, score: number): Explanation | null {
  if (!record(value) || value.kind !== 'MEAN_TREE_PATH' || value.basis !== 'RAW_PROBABILITY' ||
      !unit(value.baseValue) || !unit(value.rawValue) || Math.abs(value.rawValue - score) > 1e-8 ||
      !Array.isArray(value.factors) || value.factors.length > 5) return null
  const factors: Explanation['factors'] = []
  for (const factor of value.factors as unknown[]) {
    if (!record(factor) || typeof factor.feature !== 'string' || !Object.hasOwn(featureLabels, factor.feature) ||
        typeof factor.contribution !== 'number' || !Number.isFinite(factor.contribution) ||
        factors.some(item => item.feature === factor.feature)) return null
    factors.push({ feature: factor.feature as keyof typeof featureLabels, contribution: factor.contribution })
  }
  if (Math.abs(factors.reduce((sum, item) => sum + item.contribution, value.baseValue) - score) > 1e-8) return null
  return { kind: value.kind, basis: value.basis, baseValue: value.baseValue, rawValue: value.rawValue, factors }
}

export function decodeTaskRecommendation(value: unknown, scope: Scope): Recommendation | null {
  if (!record(value) || Object.entries(scope).some(([key, expected]) => value[key] !== expected) ||
      (value.handoff !== 'REVIEW_PENDING' && value.handoff !== 'AVAILABLE') || typeof value.capturedAt !== 'string' ||
      !Number.isFinite(Date.parse(value.capturedAt)) || !localDay(value.observedDate) ||
      !localDay(value.weekStart) || !hours(value.estimatedHoursExact) || !count(value.eligibleCount) ||
      !count(value.unscoredCount) || !record(value.exclusions) || !Array.isArray(value.candidates) ||
      value.candidates.length > Math.min(100, value.eligibleCount)) return null
  const outcome = outcomes.find(item => item === value.outcome)
  if (!outcome) return null
  const candidates: Candidate[] = []
  const ids = new Set<string>()
  for (const row of value.candidates as unknown[]) {
    if (!record(row) || typeof row.employeeId !== 'string' || typeof row.displayName !== 'string' ||
        !hours(row.remainingHoursExact) || !unit(row.workloadRatio) ||
        (row.activeTaskCount !== null && !count(row.activeTaskCount)) || ids.has(row.employeeId)) return null
    const receipt = row.selectionReceipt
    const expiry = row.expiresAt
    if (!(receipt === null && expiry === null) &&
        (value.handoff !== 'AVAILABLE' || outcome !== 'ML_RANKED' || row.source !== 'ML' ||
          typeof receipt !== 'string' || receipt.length > 4096 || !/^ai-selection-v1\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]{43}$/.test(receipt) ||
          typeof expiry !== 'string' || Date.parse(expiry) !== snapshotExpiry({ capturedAt: value.capturedAt, observedDate: value.observedDate }) ||
          Date.parse(expiry) <= Date.parse(value.capturedAt))) return null
    ids.add(row.employeeId)
    const base = {
      employeeId: row.employeeId, displayName: row.displayName, remainingHoursExact: row.remainingHoursExact,
      workloadRatio: row.workloadRatio, activeTaskCount: row.activeTaskCount,
      selectionReceipt: receipt as string | null, expiresAt: expiry as string | null,
    }
    if (outcome === 'ML_RANKED' && row.source === 'ML' && unit(row.score) && count(row.activeTaskCount)) {
      const xai = explanation(row.explanation, row.score)
      if (!xai) return null
      candidates.push({ ...base, source: 'ML', score: row.score, explanation: xai })
    } else if (outcome === 'RULE_BASED_FALLBACK' && row.source === 'RULE_BASED' && row.score === null &&
      record(row.explanation) && row.explanation.kind === 'BUSINESS_RULE') {
      candidates.push({ ...base, source: 'RULE_BASED', score: null })
    } else return null
  }
  let model: Recommendation['model'] = null
  if (outcome === 'ML_RANKED') {
    const profile = value.model
    if (!record(profile) || profile.modelVersion !== 'rms013-mlp0-v1-A-forest' ||
        profile.featureSchemaVersion !== 'recommendation-mlp0-features-v1' ||
        profile.trainingSource !== 'SYNTHETIC' || profile.displayLabel !== demoLabel ||
        typeof profile.datasetVersion !== 'string' || typeof profile.provenanceId !== 'string' ||
        !/^[a-f0-9]{64}$/.test(profile.provenanceId) ||
        !candidates.length || candidates.length + value.unscoredCount !== value.eligibleCount) return null
    model = { modelVersion: profile.modelVersion, datasetVersion: profile.datasetVersion, provenanceId: profile.provenanceId }
  } else if (value.model !== null || value.unscoredCount !== 0 ||
      (outcome === 'RULE_BASED_FALLBACK' && (!candidates.length || candidates.length !== value.eligibleCount)) ||
      (outcome === 'NO_ELIGIBLE_CANDIDATE' && value.eligibleCount !== 0) ||
      (outcome === 'CANDIDATE_LIMIT' && value.eligibleCount <= 100)) return null
  const reasons: Record<string, number> = {}
  for (const [key, total] of Object.entries(value.exclusions)) if (count(total)) reasons[key] = total
  return {
    outcome, model, candidates, eligibleCount: value.eligibleCount, unscoredCount: value.unscoredCount,
    exclusions: reasons, observedDate: value.observedDate, capturedAt: value.capturedAt,
    weekStart: value.weekStart, estimatedHoursExact: value.estimatedHoursExact,
  }
}

export function snapshotExpiry(result: Pick<Recommendation, 'capturedAt' | 'observedDate'>) {
  // The server stops honoring a receipt at five minutes or the next Vietnam midnight.
  return Math.min(Date.parse(result.capturedAt) + 300_000,
    Date.parse(result.observedDate + 'T00:00:00+07:00') + 86_400_000)
}

export function latestRecommendationRequest() {
  let active: AbortController | null = null
  return {
    start() {
      active?.abort()
      active = new AbortController()
      return active
    },
    accepts(request: AbortController) {
      return active === request && !request.signal.aborted
    },
    cancel() { active?.abort(); active = null },
  }
}
