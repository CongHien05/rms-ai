import { parseHoursInput } from '../layout/exactHours.ts'

export function parseAvailabilityInput(value: string): string | undefined {
  const text = value.trim().replace(',', '.')
  if (!/^\d{1,3}(?:\.\d{1,2})?$/.test(text) || Number(text) > 168) return
  return Number(text) === 0 ? '0' : parseHoursInput(text)
}
