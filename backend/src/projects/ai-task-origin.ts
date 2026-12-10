import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { isUUID } from 'class-validator';
import type { DataSource } from 'typeorm';
import { getAvailabilityWeek, shiftAvailabilityDate } from '../employees/availability-week.js';
import { compareHours, parseDecimalHours, parsePositiveSupport } from '../employees/decimal-hours.js';
import { assessmentDateInVietnam } from './risk-snapshot.js';
import {
  featureSchemaVersion, modelDigest, modelVersion, recommendationFeatures, type RecommendationFeatures,
} from './recommendation-inference.client.js';

export const datasetVersion = 'rms013-synthetic-timeline-v1';
export const aiSelectionPattern = /^ai-selection-v1\.([A-Za-z0-9_-]+)\.([A-Za-z0-9_-]{43})$/;
export const aiReceiptLimit = 4096;
const ttl = 5 * 60_000;

export type AiTaskOrigin = {
  version: 'ai-task-origin-v1';
  source: 'ML';
  pmAccountId: string;
  projectId: string;
  taskId: string;
  taskRevision: number;
  employeeId: string;
  devAccountId: string;
  skillId: string;
  weekStart: string;
  observedDate: string;
  deadline: string;
  requiredHoursExact: string;
  supportHoursExact: string;
  remainingHoursExact: string;
  capacityDigest: string;
  snapshotDigest: string;
  issuedAt: number;
  expiresAt: number;
  modelVersion: typeof modelVersion;
  featureSchemaVersion: typeof featureSchemaVersion;
  provenanceId: typeof modelDigest;
  datasetVersion: typeof datasetVersion;
  probability: number;
  features: RecommendationFeatures;
};

export function recommendationDemo(options: DataSource['options']) {
  const schema = process.env.RECOMMENDATION_DEMO_SCHEMA;
  return process.env.RECOMMENDATION_DEMO_ENABLED === 'true' && !!schema &&
    /^rms_ai_showcase_008_[a-z0-9_]+$/.test(schema) && 'database' in options && options.database === schema;
}

export function closedLoopDemo(options?: DataSource['options']) {
  return process.env.RECOMMENDATION_CLOSED_LOOP_ENABLED === 'true' && !!options && recommendationDemo(options) &&
    'host' in options && options.host === '127.0.0.1' && /^rms_ai_showcase_008_013_[a-z0-9_]+$/.test(String(options.database));
}

export function contextDigest(parts: readonly unknown[]) {
  return createHash('sha256').update(JSON.stringify(parts)).digest('hex');
}

export function capacityDigest(capacity: {
  availabilityRevision: number | null; declaredHoursExact: string | null; allocatedHoursExact: string;
  remainingHoursExact: string | null;
}) {
  return contextDigest([capacity.availabilityRevision, capacity.declaredHoursExact,
    capacity.allocatedHoursExact, capacity.remainingHoursExact]);
}

export function expiresAt(issuedAt: number, date: string) {
  return Math.min(issuedAt + ttl, Date.parse(shiftAvailabilityDate(date, 1) + 'T00:00:00+07:00'));
}

function keysAre(value: unknown, fields: readonly string[]): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value) &&
    Object.keys(value).length === fields.length && fields.every(field => Object.hasOwn(value, field));
}

const originKeys = [
  'version', 'source', 'pmAccountId', 'projectId', 'taskId', 'taskRevision', 'employeeId', 'devAccountId', 'skillId',
  'weekStart', 'observedDate', 'deadline', 'requiredHoursExact', 'supportHoursExact', 'remainingHoursExact',
  'capacityDigest', 'snapshotDigest', 'issuedAt', 'expiresAt',
  'modelVersion', 'featureSchemaVersion', 'provenanceId', 'datasetVersion', 'probability', 'features',
] as const satisfies readonly (keyof AiTaskOrigin)[];

export function isAiTaskOrigin(value: unknown): value is AiTaskOrigin {
  if (!keysAre(value, originKeys) || value.version !== 'ai-task-origin-v1' || value.source !== 'ML' ||
      value.modelVersion !== modelVersion || value.featureSchemaVersion !== featureSchemaVersion ||
      value.provenanceId !== modelDigest || value.datasetVersion !== datasetVersion ||
      ![value.pmAccountId, value.projectId, value.taskId, value.employeeId, value.devAccountId, value.skillId]
        .every(id => isUUID(id)) ||
      typeof value.taskRevision !== 'number' || !Number.isInteger(value.taskRevision) ||
      value.taskRevision < 0 || value.taskRevision > 4294967295 ||
      typeof value.probability !== 'number' || !Number.isFinite(value.probability) ||
      value.probability < 0 || value.probability > 1 ||
      ![value.capacityDigest, value.snapshotDigest].every(digest => typeof digest === 'string' && /^[a-f0-9]{64}$/.test(digest)) ||
      !keysAre(value.features, recommendationFeatures) ||
      !Object.values(value.features).every(amount => typeof amount === 'number' && Number.isFinite(amount) && amount >= 0) ||
      typeof value.issuedAt !== 'number' || !Number.isSafeInteger(value.issuedAt) || value.issuedAt < 0 ||
      value.issuedAt > 253402214400000 || typeof value.observedDate !== 'string' ||
      typeof value.deadline !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value.deadline)) return false;
  const at = new Date(value.issuedAt);
  const week = getAvailabilityWeek(at);
  const required = parsePositiveSupport(value.requiredHoursExact);
  const remaining = parseDecimalHours(value.remainingHoursExact);
  return value.observedDate === assessmentDateInVietnam(at) && value.weekStart === week.weekStart &&
    value.deadline >= value.observedDate && value.deadline <= week.weekEnd &&
    value.expiresAt === expiresAt(value.issuedAt, value.observedDate) && value.expiresAt > value.issuedAt &&
    required !== null && remaining !== null && value.supportHoursExact === value.requiredHoursExact &&
    compareHours(remaining, required) >= 0;
}

export function originFresh(origin: AiTaskOrigin, now = new Date()) {
  return now.getTime() >= origin.issuedAt && now.getTime() < origin.expiresAt &&
    assessmentDateInVietnam(now) === origin.observedDate && getAvailabilityWeek(now).weekStart === origin.weekStart;
}

function selectionMac(key: Buffer, payload: string) {
  return createHmac('sha256', key).update('rms-ai/ai-task/selection/v1:' + payload, 'ascii').digest();
}

export function signSelection(key: Buffer, origin: AiTaskOrigin) {
  const payload = Buffer.from(JSON.stringify(origin), 'utf8').toString('base64url');
  const token = `ai-selection-v1.${payload}.${selectionMac(key, payload).toString('base64url')}`;
  return token.length <= aiReceiptLimit && isAiTaskOrigin(origin) ? token : null;
}

export function verifySelection(key: Buffer, token: string): AiTaskOrigin | null {
  const parts = token.length <= aiReceiptLimit ? aiSelectionPattern.exec(token) : null;
  if (!parts || parts[0] !== token) return null;
  const [, payload, signature] = parts;
  const mac = Buffer.from(signature, 'base64url');
  const bytes = Buffer.from(payload, 'base64url');
  if (mac.length !== 32 || mac.toString('base64url') !== signature || bytes.toString('base64url') !== payload ||
      !timingSafeEqual(mac, selectionMac(key, payload))) return null;
  try {
    const value: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
    return isAiTaskOrigin(value) ? value : null;
  } catch {
    return null;
  }
}
