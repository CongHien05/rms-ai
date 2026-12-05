import {
  BadGatewayException,
  GatewayTimeoutException,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import type { Task } from '../tasks/task.entity.js';

export interface RiskRequest {
  projectId: string;
  assessmentDate: string;
  tasks: Pick<Task, 'status' | 'dueDate'>[];
}

type RiskCounts = {
  projectId: string;
  eligibleTaskCount: number;
  openTasksMissingDeadline: number;
};

export const riskFeatureNames = [
  'eligible_task_count',
  'blocked_task_count',
  'todo_task_count',
  'due_within_two_days_count',
  'mean_days_to_due',
] as const;

export type RiskExplanation = {
  intercept: number;
  logit: number;
  contributions: {
    featureName: (typeof riskFeatureNames)[number];
    featureValue: number;
    contribution: number;
  }[];
};

type ScoredRisk = { status: 'scored'; probability: number; modelVersion: string };
type UnscoredRisk = {
  status: 'missing_deadlines' | 'no_tasks_due_in_window';
  probability: null;
  modelVersion: null;
};

export type RiskPrediction = RiskCounts & (ScoredRisk & { explanation?: RiskExplanation } | UnscoredRisk);

function isCount(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function parseExplanation(value: unknown, probability: number): RiskExplanation | undefined {
  if (!value || typeof value !== 'object') return;
  const { intercept, logit, contributions } = value as Record<string, unknown>;
  if (!isFiniteNumber(intercept) || !isFiniteNumber(logit) ||
      !Array.isArray(contributions) || contributions.length !== riskFeatureNames.length) return;

  const terms: RiskExplanation['contributions'] = [];
  let total = 0;
  let correction = 0;
  for (const [index, featureName] of riskFeatureNames.entries()) {
    const entry: unknown = contributions[index];
    if (!entry || typeof entry !== 'object') return;
    const term = entry as Record<string, unknown>;
    if (term.featureName !== featureName || !isFiniteNumber(term.featureValue) ||
        term.featureValue < 0 || !isFiniteNumber(term.contribution)) return;
    terms.push({ featureName, featureValue: term.featureValue, contribution: term.contribution });

    // Use compensated summation to match Python 3.12 sum(float) at larger logits.
    const next = total + term.contribution;
    correction += Math.abs(total) >= Math.abs(term.contribution)
      ? (total - next) + term.contribution
      : (term.contribution - next) + total;
    total = next;
  }

  const calculatedLogit = intercept + (total + correction);
  const odds = Math.exp(-Math.abs(logit));
  const calculatedProbability = (logit >= 0 ? 1 : odds) / (1 + odds);
  if (!Number.isFinite(calculatedLogit) || Math.abs(calculatedLogit - logit) > 1e-12 ||
      Math.abs(calculatedProbability - probability) > 1e-12) return;
  return { intercept, logit, contributions: terms };
}

function isPrediction(
  value: unknown,
  request: RiskRequest,
): value is RiskCounts & (ScoredRisk & { explanation?: unknown } | UnscoredRisk) {
  if (!value || typeof value !== 'object') return false;
  const response = value as Record<string, unknown>;
  const {
    probability,
    modelVersion,
    eligibleTaskCount,
    openTasksMissingDeadline,
  } = response;
  if (
    response.projectId !== request.projectId ||
    !isCount(eligibleTaskCount) ||
    !isCount(openTasksMissingDeadline) ||
    eligibleTaskCount + openTasksMissingDeadline > request.tasks.length
  )
    return false;

  if (response.status === 'scored') {
    return (
      eligibleTaskCount > 0 &&
      openTasksMissingDeadline === 0 &&
      isFiniteNumber(probability) &&
      probability >= 0 &&
      probability <= 1 &&
      typeof modelVersion === 'string' &&
      modelVersion.trim().length > 0 && modelVersion.length <= 128
    );
  }
  return (
    probability === null &&
    modelVersion === null &&
    ((response.status === 'missing_deadlines' &&
      openTasksMissingDeadline > 0) ||
      (response.status === 'no_tasks_due_in_window' &&
        eligibleTaskCount === 0 &&
        openTasksMissingDeadline === 0))
  );
}

@Injectable()
export class RiskClient {
  async predict(request: RiskRequest, body = JSON.stringify(request)): Promise<RiskPrediction> {
    const token = process.env.RISK_SERVICE_TOKEN;
    if (!token || !/^[A-Za-z0-9_-]{43}$/.test(token) || Buffer.from(token, 'base64url').toString('base64url') !== token) {
      throw new ServiceUnavailableException('Dịch vụ đánh giá rủi ro chưa được cấu hình.');
    }
    const endpoint = this.endpoint();
    const signal = AbortSignal.timeout(4000);
    let response: Response;
    let payload: unknown;
    try {
      response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Risk-Service-Token': token },
        redirect: 'manual',
        body,
        signal,
      });
      payload = response.ok ? await readRiskResponse(response) : null;
    } catch (error) {
      if (signal.aborted) {
        throw new GatewayTimeoutException(
          'Dịch vụ đánh giá rủi ro phản hồi quá chậm.',
        );
      }
      if (error instanceof BadGatewayException) throw error;
      if (error instanceof SyntaxError) {
        throw new BadGatewayException(
          'Dịch vụ đánh giá rủi ro trả dữ liệu sai định dạng.',
        );
      }
      throw new ServiceUnavailableException(
        'Không kết nối được dịch vụ đánh giá rủi ro.',
      );
    }

    if (!response.ok || !isPrediction(payload, request)) {
      throw new BadGatewayException(
        'Dịch vụ đánh giá rủi ro trả kết quả không hợp lệ.',
      );
    }

    const { projectId, status, eligibleTaskCount, openTasksMissingDeadline } =
      payload;
    const counts = { projectId, eligibleTaskCount, openTasksMissingDeadline };
    if (status === 'scored') {
      const explanation = payload.modelVersion === 'synthetic-logreg-v1'
        ? parseExplanation(payload.explanation, payload.probability)
        : undefined;
      return {
        ...counts,
        status,
        probability: payload.probability,
        modelVersion: payload.modelVersion,
        ...(explanation ? { explanation } : {}),
      };
    }
    return { ...counts, status, probability: null, modelVersion: null };
  }

  private endpoint(): string {
    const configured = process.env.AI_SERVICE_URL?.trim() || 'http://127.0.0.1:8001';
    try {
      const url = new URL(configured);
      const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
      if ((url.protocol !== 'https:' && !(url.protocol === 'http:' && local)) ||
          url.username || url.password || url.hash || url.search) throw new Error();
      return url.href.replace(/\/+$/, '') + '/risk/predict';
    } catch {
      throw new ServiceUnavailableException('Địa chỉ dịch vụ đánh giá rủi ro không hợp lệ.');
    }
  }
}

async function readRiskResponse(response: Response): Promise<unknown> {
  const reader = response.body?.getReader();
  if (!reader) throw new SyntaxError('Empty response');
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > 64 * 1024) {
      void reader.cancel().catch(() => undefined);
      throw new BadGatewayException('Phản hồi đánh giá vượt giới hạn dung lượng.');
    }
    chunks.push(value);
  }
  return JSON.parse(Buffer.concat(chunks, size).toString('utf8')) as unknown;
}
