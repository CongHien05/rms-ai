import { BadRequestException } from '@nestjs/common';

export const riskUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function riskPage(query: Record<string, unknown>, scope: string, needsTimestamp: boolean) {
  const { limit = '25', cursor } = query;
  if (Object.keys(query).some(key => key !== 'limit' && key !== 'cursor') ||
      typeof limit !== 'string' || !/^(?:[1-9]|[1-9][0-9]|100)$/.test(limit)) throw invalidPage();
  if (cursor === undefined) return { limit: Number(limit), after: null };
  if (typeof cursor !== 'string' || !/^[A-Za-z0-9_-]{1,256}$/.test(cursor)) throw invalidPage();
  const bytes = Buffer.from(cursor, 'base64url');
  const [boundTo, id, capturedAt, ...extra] = bytes.toString('utf8').split('|');
  if (bytes.toString('base64url') !== cursor || boundTo !== scope || !riskUuid.test(id) || extra.length ||
      (needsTimestamp ? !validTimestamp(capturedAt) : capturedAt !== undefined)) throw invalidPage();
  return { limit: Number(limit), after: { id, capturedAt } };
}

export function riskCursor(scope: string, id: string, capturedAt?: string) {
  return Buffer.from([scope, id, ...(capturedAt ? [capturedAt] : [])].join('|'), 'utf8').toString('base64url');
}

function validTimestamp(value: string | undefined) {
  if (!value || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{6}Z$/.test(value)) return false;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 23) === value.slice(0, 23);
}

function invalidPage() {
  return new BadRequestException('Tham số phân trang không hợp lệ.');
}
