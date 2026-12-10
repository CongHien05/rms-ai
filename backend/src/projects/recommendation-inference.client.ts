import { Injectable } from '@nestjs/common';

export const modelVersion = 'rms013-mlp0-v1-A-forest';
export const featureSchemaVersion = 'recommendation-mlp0-features-v1';
export const modelDigest = '3676ea1cb7868d11b3a569566cf1ab79c0f4f9fd857760ebd55cb3d9169e6fd0';
export const demoLabel = 'PROPOSED DEMO — SYNTHETIC DATA';
export const candidateLimit = 100;

export const recommendationFeatures = [
  'estimatedHours', 'daysUntilDeadline', 'remainingHours', 'workloadRatio', 'activeTaskCount',
] as const;
type Feature = typeof recommendationFeatures[number];
export type RecommendationFeatures = Record<Feature, number>;

type TreeExplanation = {
  kind: 'MEAN_TREE_PATH';
  basis: 'RAW_PROBABILITY';
  baseValue: number;
  rawValue: number;
  factors: { feature: Feature; contribution: number }[];
};

type Scored = {
  candidateKey: number;
  status: 'SCORED';
  probability: number;
  explanation: TreeExplanation;
};
type Unscored = { candidateKey: number; status: 'UNSCORED'; probability: null; explanation: null };
type InferenceResult =
  | { status: 'ok'; predictions: (Scored | Unscored)[] }
  | { status: 'AI_UNAVAILABLE' | 'INVALID_MODEL_RESPONSE' };

const requestLimit = 64 * 1024;
const responseLimit = 256 * 1024;
const tolerance = 1e-8;

function record(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function probability(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 1;
}

function explanation(value: unknown, score: number): TreeExplanation | null {
  if (!record(value) || value.kind !== 'MEAN_TREE_PATH' || value.basis !== 'RAW_PROBABILITY' ||
      !probability(value.baseValue) || !probability(value.rawValue) ||
      Math.abs(value.rawValue - score) > tolerance || !Array.isArray(value.factors) ||
      value.factors.length > recommendationFeatures.length) return null;

  const factors: TreeExplanation['factors'] = [];
  for (const entry of value.factors as unknown[]) {
    if (!record(entry) || typeof entry.contribution !== 'number' ||
        !Number.isFinite(entry.contribution) || Math.abs(entry.contribution) > 1) return null;
    const feature = recommendationFeatures.find(name => name === entry.feature);
    if (!feature || factors.some(item => item.feature === feature)) return null;
    factors.push({ feature, contribution: entry.contribution });
  }
  const total = factors.reduce((sum, entry) => sum + entry.contribution, value.baseValue);
  if (Math.abs(total - score) > tolerance) return null;
  return { kind: value.kind, basis: value.basis, baseValue: value.baseValue, rawValue: value.rawValue, factors };
}

export function decodeInference(value: unknown, requestId: string, count: number): (Scored | Unscored)[] | null {
  if (!record(value) || value.requestId !== requestId || value.modelVersion !== modelVersion ||
      value.featureSchemaVersion !== featureSchemaVersion || value.trainingSource !== 'SYNTHETIC' ||
      value.provenanceId !== modelDigest || !Array.isArray(value.predictions) ||
      value.predictions.length !== count) return null;

  const predictions = new Map<number, Scored | Unscored>();
  for (const item of value.predictions as unknown[]) {
    if (!record(item) || typeof item.candidateKey !== 'number' || !Number.isInteger(item.candidateKey) ||
        item.candidateKey < 0 || item.candidateKey >= count || predictions.has(item.candidateKey)) return null;
    const candidateKey = item.candidateKey;
    if (item.status === 'UNSCORED' && item.probability === null && item.explanation === null &&
        item.reason === 'OUTSIDE_MODEL_SUPPORT') {
      predictions.set(candidateKey, { candidateKey, status: 'UNSCORED', probability: null, explanation: null });
      continue;
    }
    if (item.status !== 'SCORED' || !probability(item.probability)) return null;
    const xai = explanation(item.explanation, item.probability);
    if (!xai) return null;
    predictions.set(candidateKey, { candidateKey, status: 'SCORED', probability: item.probability, explanation: xai });
  }
  return [...predictions.values()];
}

function recommendationEndpoint(): URL {
  const url = new URL(process.env.AI_SERVICE_URL?.trim() || 'http://127.0.0.1:8001');
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  if ((url.protocol !== 'https:' && !(url.protocol === 'http:' && local)) ||
      url.username || url.password || url.hash || url.search) throw new RangeError('Invalid AI service URL');
  url.pathname = url.pathname.replace(/\/+$/, '') + '/recommendation/predict';
  return url;
}

async function readBody(response: Response): Promise<unknown> {
  const reader = response.body?.getReader();
  if (!reader) throw new SyntaxError('Missing inference response');
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > responseLimit) throw new SyntaxError('Inference response is too large');
      chunks.push(value);
    }
  } finally {
    void reader.cancel().catch(() => undefined);
  }
  return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks, size))) as unknown;
}

@Injectable()
export class RecommendationInferenceClient {
  async predict(requestId: string, rows: RecommendationFeatures[]): Promise<InferenceResult> {
    const token = process.env.RECOMMENDATION_SERVICE_TOKEN;
    if (!token || token === process.env.RISK_SERVICE_TOKEN || !/^[A-Za-z0-9_-]{43}$/.test(token) ||
        Buffer.from(token, 'base64url').toString('base64url') !== token) return { status: 'AI_UNAVAILABLE' };
    if (rows.length < 1 || rows.length > candidateLimit) return { status: 'INVALID_MODEL_RESPONSE' };
    const body = JSON.stringify({
      requestId, featureSchemaVersion,
      candidates: rows.map((row, candidateKey) => ({ candidateKey, ...row })),
    });
    if (Buffer.byteLength(body) > requestLimit) return { status: 'INVALID_MODEL_RESPONSE' };

    try {
      const response = await fetch(recommendationEndpoint(), {
        method: 'POST', body, redirect: 'error', signal: AbortSignal.timeout(1500),
        headers: { 'Content-Type': 'application/json', 'X-Recommendation-Service-Token': token },
      });
      if (!response.ok) {
        void response.body?.cancel().catch(() => undefined);
        return { status: response.status === 422 ? 'INVALID_MODEL_RESPONSE' : 'AI_UNAVAILABLE' };
      }
      if (response.headers.get('content-type')?.split(';', 1)[0].trim() !== 'application/json') {
        void response.body?.cancel().catch(() => undefined);
        return { status: 'INVALID_MODEL_RESPONSE' };
      }
      const predictions = decodeInference(await readBody(response), requestId, rows.length);
      return predictions ? { status: 'ok', predictions } : { status: 'INVALID_MODEL_RESPONSE' };
    } catch (error) {
      return { status: error instanceof SyntaxError ? 'INVALID_MODEL_RESPONSE' : 'AI_UNAVAILABLE' };
    }
  }
}
