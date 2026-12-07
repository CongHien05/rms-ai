import { parseRiskAssessment } from './riskAssessmentResponse.ts'

export const percent = new Intl.NumberFormat('vi-VN', { style: 'percent', maximumFractionDigits: 2 })
export const riskTime = new Intl.DateTimeFormat('vi-VN', {
  timeZone: 'Asia/Ho_Chi_Minh', dateStyle: 'short', timeStyle: 'medium',
})

export const freshnessLabels = {
  never_assessed: 'Chưa đánh giá', needs_reassessment: 'Cần đánh giá lại',
  current: 'Phù hợp tại thời điểm kiểm tra', unknown: 'Chưa xác định được độ mới',
} as const
const reasonLabels: Record<string, string> = {
  TASK_INPUT_CHANGED: 'Dữ liệu trạng thái hoặc hạn Task đã thay đổi',
  ASSESSMENT_DATE_CHANGED: 'Đã sang ngày đánh giá mới', INPUT_POLICY_CHANGED: 'Quy tắc đầu vào đã thay đổi',
  MODEL_CHANGED: 'Mô hình đã thay đổi', MODEL_IDENTITY_UNAVAILABLE: 'Chưa xác minh được mô hình hiện hành',
  TASK_INPUT_UNAVAILABLE: 'Chưa đọc được dữ liệu Task hiện hành', INPUT_SCHEMA_UNAVAILABLE: 'Chưa xác minh được schema đầu vào',
  UNSCORED: 'Có lượt chưa chấm điểm', IDENTITY_UNVERIFIED: 'Chưa xác minh được định danh mô hình',
  MODEL_OR_SCHEMA_MISMATCH: 'Mô hình hoặc schema khác nhau', FEATURE_UNAVAILABLE: 'Thiếu dữ liệu feature',
  XAI_UNAVAILABLE: 'Thiếu giải thích XAI tương thích',
}
export const reasonLabel = (reason: string) => reasonLabels[reason] ?? 'Chưa xác minh được dữ liệu'

export function record(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value) ? value as Record<string, unknown> : null
}

export function isTimestamp(value: unknown): value is string {
  return typeof value === 'string' && Number.isFinite(Date.parse(value))
}

export function readFreshness(value: unknown) {
  const data = record(value)
  const status = data?.status
  if (typeof status !== 'string' || !Object.hasOwn(freshnessLabels, status)) return null
  return { status: status as keyof typeof freshnessLabels,
    reasons: [...strings(data?.reasons), ...strings(data?.unavailable)] }
}

function strings(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : []
}

export function readRiskItem(value: unknown, projectId: string) {
  const assessment = parseRiskAssessment(value, projectId)
  const data = record(value)
  if (!assessment || !data || typeof data.assessmentId !== 'string' ||
      !isTimestamp(data.capturedAt) || !isTimestamp(data.completedAt)) return null
  const versions = [data.scoringIdentity, data.snapshotSchemaVersion, data.inputPolicyVersion,
    data.featureSchemaVersion, data.modelVersion]
  return { assessment, id: data.assessmentId, capturedAt: data.capturedAt, completedAt: data.completedAt,
    trendIdentity: versions.every(item => typeof item === 'string' && item.length) ? JSON.stringify(versions) : null }
}
export type RiskItem = NonNullable<ReturnType<typeof readRiskItem>>

export function readRiskPage(value: unknown, projectId: string) {
  const data = record(value)
  if (!data || !Array.isArray(data.items) || !isTimestamp(data.asOf) ||
      (data.nextCursor !== null && typeof data.nextCursor !== 'string')) return null
  const items = data.items.map(item => readRiskItem(item, projectId))
  if (items.some(item => item === null)) return null
  const latest = readRiskItem(data.latest, projectId)
  const freshness = readFreshness(record(data.latest)?.freshness)
  if (data.latest != null && (!latest || !freshness)) return null
  return { items: items as RiskItem[], nextCursor: data.nextCursor, asOf: data.asOf, latest, freshness }
}

export const RISK_TREND_AXIS_TICKS = [0, 0.5, 1] as const

export function riskScore(assessment: RiskItem['assessment']) {
  if (assessment.probability !== null) return percent.format(assessment.probability)
  return assessment.status === 'missing_deadlines' ? 'Thiếu hạn Task' : 'Không có Task mở đến hạn'
}

export function trendSegments(newest: RiskItem[]) {
  const segments: { index: number; score: number }[][] = []
  let active: { index: number; score: number }[] | undefined
  let previous: string | null = null
  for (const [index, item] of [...newest].reverse().entries()) {
    const { probability } = item.assessment
    if (probability === null) { active = undefined; previous = null; continue }
    if (!active || !item.trendIdentity || item.trendIdentity !== previous) {
      active = []
      segments.push(active)
    }
    active.push({ index, score: probability })
    previous = item.trendIdentity
  }
  return segments
}
