import { addHours, decimalFromNumber, subtractHours, type DecimalHours } from './decimal-hours.js';
import type { CapacityEntry } from './remaining-availability.service.js';

function fixedPoint({ coefficient, exponent }: DecimalHours): string {
  if (coefficient === 0n) return '0';
  const sign = coefficient < 0n ? '-' : '';
  const digits = (coefficient < 0n ? -coefficient : coefficient).toString();
  if (exponent >= 0) return sign + digits + '0'.repeat(exponent);
  const padded = digits.padStart(1 - exponent, '0');
  return `${sign}${padded.slice(0, exponent)}.${padded.slice(exponent)}`;
}

function utilizationPercent(allocated: DecimalHours, declared: DecimalHours) {
  if (declared.coefficient === 0n) return null;
  const shift = allocated.exponent - declared.exponent + 4;
  const numerator = allocated.coefficient * 10n ** BigInt(Math.max(0, shift));
  const denominator = declared.coefficient * 10n ** BigInt(Math.max(0, -shift));
  const rounded = (numerator * 2n + denominator) / (denominator * 2n);
  return fixedPoint({ coefficient: rounded, exponent: -2 }).replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '');
}

export function summarizeResourceWeek(entries: Iterable<CapacityEntry>) {
  const countsByStatus = { MISSING: 0, AVAILABLE: 0, EXHAUSTED: 0, OVER_ALLOCATED: 0 };
  let employeeCount = 0;
  let declared = decimalFromNumber(0);
  let withDeclaration = decimalFromNumber(0);
  let withoutDeclaration = decimalFromNumber(0);
  for (const row of entries) {
    employeeCount++;
    countsByStatus[row.capacity.status]++;
    if (row.declared) {
      declared = addHours(declared, row.declared);
      withDeclaration = addHours(withDeclaration, row.allocated);
    } else {
      withoutDeclaration = addHours(withoutDeclaration, row.allocated);
    }
  }
  const declaredHours = fixedPoint(declared);
  const allocatedWithDeclarationHours = fixedPoint(withDeclaration);
  return {
    employeeCount, countsByStatus, declaredHours,
    allocatedHours: fixedPoint(addHours(withDeclaration, withoutDeclaration)),
    allocatedWithDeclarationHours,
    allocatedWithoutDeclarationHours: fixedPoint(withoutDeclaration),
    remainingOnDeclarationsHours: fixedPoint(subtractHours(declared, withDeclaration)),
    utilizationPercent: utilizationPercent(withDeclaration, declared),
    utilization: { numeratorHours: allocatedWithDeclarationHours, denominatorHours: declaredHours, scope: 'DECLARED_EMPLOYEES' as const },
  };
}
