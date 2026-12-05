import { decimalFromNumber } from './decimal-hours.js';
import type { CapacityEntry } from './remaining-availability.service.js';
import { summarizeResourceWeek } from './resource-planning-summary.js';

function row(declared: number | null, allocated: number, status: CapacityEntry['capacity']['status']): CapacityEntry {
  return { declared: declared === null ? null : decimalFromNumber(declared), allocated: decimalFromNumber(allocated),
    revision: declared === null ? null : 1, capacity: { status, weekStart: '2026-12-07',
      declaredHoursExact: null, allocatedHoursExact: '0', remainingHoursExact: null } };
}

describe('four-week roster aggregate arithmetic', () => {
  it('reports the full allocation scope, keeps missing distinct, and rounds utilization half-up', () => {
    expect(summarizeResourceWeek([row(128, 3, 'AVAILABLE'), row(null, 7.301, 'MISSING'), row(0, 1, 'OVER_ALLOCATED')])).toEqual({
      employeeCount: 3, countsByStatus: { AVAILABLE: 1, MISSING: 1, EXHAUSTED: 0, OVER_ALLOCATED: 1 },
      allocatedHours: '11.301', allocatedWithDeclarationHours: '4', allocatedWithoutDeclarationHours: '7.301',
      declaredHours: '128', remainingOnDeclarationsHours: '124', utilizationPercent: '3.13',
      utilization: { numeratorHours: '4', denominatorHours: '128', scope: 'DECLARED_EMPLOYEES' },
    });
  });

  it('keeps zero denominators and totals above Number.MAX_VALUE exact', () => {
    expect(summarizeResourceWeek([row(0, 0, 'EXHAUSTED'), row(null, 2, 'MISSING')])).toMatchObject({
      utilizationPercent: null, declaredHours: '0', allocatedHours: '2',
    });
    const large = row(Number.MAX_VALUE, 0, 'AVAILABLE');
    expect(summarizeResourceWeek([large, large])).toMatchObject({
      declaredHours: '35953862697246314' + '0'.repeat(292), utilizationPercent: '0',
    });
  });
});
