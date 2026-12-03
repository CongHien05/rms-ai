import { describe, expect, it } from 'vitest';
import { solveExactFlow } from './exact-max-flow.js';
import { baseline, exhaustive, fixtures, generatedCases } from './optimization-fixtures.js';

describe('verified exact maximum flow', () => {
  it.each([0, 1, 2])('matches the locked fixed case %i', index => {
    const input = fixtures[index];
    const result = solveExactFlow(input);
    expect(result.totals.fulfilledUnits).toBe(['8', '10', '6'][index]);
    if (index === 1) expect(result.skills.flatMap(s => s.suggestions.map(x => x.supportHoursExact)))
      .toEqual(['2e0', '2e0', '4e0', '1e0', '1e0']);
  });

  it.each(generatedCases().map((input, index) => ({ input, index })))('matches oracle and tie vector for seeded case $index', ({ input }) => {
    const { capacity, demand, eligible } = input;
    const expected = exhaustive([...capacity], [...demand], eligible);
    const text = (units: number) => units ? units + 'e-1' : '0';
    const result = solveExactFlow({ capacity: capacity.map(text), demand: demand.map(text), eligible });
    expect(Number(result.totals.fulfilledUnits) * 10 ** (result.totals.unitExponent + 1)).toBe(expected.total);
    expect(expected.total).toBeGreaterThanOrEqual(baseline(capacity, demand, eligible, false));
    expect(expected.total).toBeGreaterThanOrEqual(baseline(capacity, demand, eligible, true));
    const vector = eligible.flatMap((group, j) => group.map(i => {
      const exact = result.skills[j].suggestions.find(item => item.employeeIndex === i)?.supportHoursExact ?? '0';
      return Math.round(Number(exact) * 10);
    }));
    expect(vector).toEqual(expected.vector);
  });

  it('keeps exact decimal output and shares capacity between Skills', () => {
    const result = solveExactFlow({ capacity: ['2e-1'], demand: ['1e-1', '1e-1', '1e-1'], eligible: [[0], [0], [0]] });
    expect(result.totals).toEqual({ unitExponent: -1, fulfilledUnits: '2', unmetUnits: '1' });
    expect(result.skills.map(row => row.fulfilledHoursExact)).toEqual(['1e-1', '1e-1', '0']);
  });

  it('preserves small amounts and totals beyond max double', () => {
    const result = solveExactFlow({ capacity: ['1e308', '1e308', '5e-324'], demand: ['1e308', '1e308', '5e-324'],
      eligible: [[0], [1], [2]] });
    expect(result.totals.fulfilledUnits).toBe('2' + '0'.repeat(631) + '5');
    expect(result.skills[2].fulfilledHoursExact).toBe('5e-324');
  });
});
