import { apiFetch } from '../auth/session.ts'
import { exactHoursInput, parseHoursInput } from '../layout/exactHours.ts'
export type SimulationInput = {
  projectId: string
  employeeId: string
  skillId: string
  weekStart: string
  requiredHours: number
  supportHours: number
  supportHoursExact?: string
  recommendationContext?: string
  aiSelection?: { receipt: string; remainingHoursExact: string; expiresAt: string }
}

export type Impact = {
  hypotheticalSupportHours: number
  remainingRequiredHours: number
  remainingAvailableHours: number
}

export type DecisionEvidence = { simulationId: string; simulationToken: string }

type Failure = { status: 'invalid' | 'missing' | 'error'; message: string }

export type SimulationState =
  | { status: 'idle' | 'loading' | 'stale' }
  | { status: 'success'; impact: Impact; impactExact?: Record<keyof Impact, string>; evidence?: DecisionEvidence;
      availableHoursBefore: number; availableHoursBeforeExact?: string }
  | Failure

type SendSimulation = (input: SimulationInput, runId: string, signal: AbortSignal) => Promise<Response>

function sendSimulation(input: SimulationInput, runId: string, signal: AbortSignal) {
  const { projectId, aiSelection, ...scenario } = input
  return apiFetch(`/api/projects/${projectId}/${aiSelection ? 'ai-task-recommendations/what-if' : 'simulations'}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(aiSelection ? { runId, selectionReceipt: aiSelection.receipt } : { runId, scenario }),
    signal,
  })
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object'
}

function isNonNegativeHour(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
}

function readEvidence(body: unknown): DecisionEvidence | undefined {
  if (!isRecord(body) || !isRecord(body.decisionEvidence)) return undefined
  const { simulationId, simulationToken } = body.decisionEvidence
  if (typeof simulationId !== 'string' || !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(simulationId) ||
    typeof simulationToken !== 'string' || simulationToken.length > 4096 ||
    !/^v[123]\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]{43}$/.test(simulationToken)) return undefined
  return { simulationId, simulationToken }
}

function readImpact(body: unknown, input: SimulationInput, runId: string) {
  if (!isRecord(body) || body.outcome !== 'available' || body.runId !== runId ||
    typeof body.scenarioReference !== 'string' || !/^[a-f0-9]{64}$/.test(body.scenarioReference) ||
    !isRecord(body.snapshot) || !isRecord(body.expectedImpact)) return null

  const { snapshot, expectedImpact } = body
  for (const key of ['projectId', 'employeeId', 'skillId', 'weekStart', 'requiredHours', 'supportHours'] as const) {
    if (snapshot[key] !== input[key]) return null
  }
  if (!isNonNegativeHour(snapshot.availableHours) || snapshot.availableHours < input.supportHours) return null
  for (const key of ['hypotheticalSupportHours', 'remainingRequiredHours', 'remainingAvailableHours'] as const) {
    if (!isNonNegativeHour(expectedImpact[key])) return null
  }
  if (expectedImpact.hypotheticalSupportHours !== input.supportHours) return null
  return { impact: expectedImpact as Impact, availableHoursBefore: snapshot.availableHours }
}

function readExactImpact(body: Record<string, unknown>, input: SimulationInput, impact: Impact) {
  const { snapshotExact, expectedImpactExact, snapshot } = body
  if (!isRecord(snapshotExact) || !isRecord(expectedImpactExact) || !isRecord(snapshot)) return null
  const valid = (exact: unknown, value: unknown): exact is string => typeof exact === 'string' &&
    exactHoursInput(exact) !== '' && !exact.startsWith('-') && Number(exact) === value
  if (!valid(snapshotExact.availableHoursExact, snapshot.availableHours) ||
      !valid(snapshotExact.supportHoursExact, input.supportHours) ||
      snapshotExact.supportHoursExact !== (input.supportHoursExact ?? parseHoursInput(String(input.supportHours))) ||
      snapshotExact.supportHoursExact !== expectedImpactExact.hypotheticalSupportHours) return null
  for (const key of ['hypotheticalSupportHours', 'remainingRequiredHours', 'remainingAvailableHours'] as const) {
    if (!valid(expectedImpactExact[key], impact[key])) return null
  }
  return { impactExact: expectedImpactExact as Record<keyof Impact, string>, availableHoursBeforeExact: snapshotExact.availableHoursExact }
}

const unavailable: Failure = { status: 'error', message: 'Chưa thể mô phỏng. Vui lòng thử lại.' }
const simulationTimeoutMs = 10_000

function failureFor(status: number, body: unknown): Failure {
  const message = isRecord(body) && typeof body.message === 'string' ? body.message : undefined
  if (status === 400 || status === 404) {
    return { status: 'invalid', message: message ?? 'Phương án không hợp lệ. Kiểm tra số giờ hoặc tải lại đề xuất.' }
  }
  if (status === 422) {
    return { status: 'missing', message: message ?? 'Chưa có dữ liệu giờ trống cho tuần đã chọn.' }
  }
  return unavailable
}

export function recommendationPresentation(outcome: string | undefined, count: number) {
  if (count > 0) return 'candidates'
  return outcome === 'unavailable' ? 'missing' : 'empty'
}

export class SimulationRun {
  private revision = 0
  private current: { runId: string; revision: number; controller: AbortController } | null = null

  invalidate() {
    this.revision += 1
    this.current?.controller.abort()
    this.current = null
  }

  async execute(
    input: SimulationInput,
    publish: (state: SimulationState) => void,
    send: SendSimulation = sendSimulation,
  ) {
    this.current?.controller.abort()
    const attempt = { runId: crypto.randomUUID(), revision: this.revision, controller: new AbortController() }
    this.current = attempt
    const isCurrent = () => this.current === attempt && this.revision === attempt.revision
    const expired = () => !!input.aiSelection && Date.parse(input.aiSelection.expiresAt) <= Date.now()
    publish({ status: 'loading' })

    const { signal } = attempt.controller
    let timeout: ReturnType<typeof setTimeout> | undefined
    const cancelled = new Promise<never>((_, reject) => {
      signal.addEventListener('abort', () => reject(signal.reason), { once: true })
      timeout = setTimeout(() => attempt.controller.abort(), simulationTimeoutMs)
    })
    const readResponse = async () => {
      const response = await send(input, attempt.runId, signal)
      const body: unknown = await response.json().catch(() => null)
      return { response, body }
    }

    try {
      if (expired()) {
        publish({ status: 'stale' })
        return
      }
      const { response, body } = await Promise.race([readResponse(), cancelled])
      if (!isCurrent()) return
      if (expired() || (input.aiSelection && response.status === 409)) {
        publish({ status: 'stale' })
        return
      }
      if (!response.ok) {
        publish(failureFor(response.status, body))
        return
      }
      const parsed = readImpact(body, input, attempt.runId)
      const evidence = parsed ? readEvidence(body) : undefined
      const isV3 = evidence?.simulationToken.startsWith('v3.') === true
      if (!parsed || !isRecord(body) || Boolean(input.aiSelection) !== isV3) {
        publish(unavailable)
        return
      }
      const needsExact = body.snapshotExact !== undefined || body.expectedImpactExact !== undefined ||
        isV3 || evidence?.simulationToken.startsWith('v2.') || input.supportHoursExact !== undefined
      const exact = needsExact ? readExactImpact(body, input, parsed.impact) : undefined
      publish((needsExact && !exact) || (input.aiSelection && exact?.availableHoursBeforeExact !== input.aiSelection.remainingHoursExact) ? unavailable : {
        status: 'success', ...parsed, ...(evidence ? { evidence } : {}), ...exact,
      })
    } catch {
      if (isCurrent()) publish(unavailable)
    } finally {
      clearTimeout(timeout)
      if (isCurrent()) this.current = null
    }
  }
}
