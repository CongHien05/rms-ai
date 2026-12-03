import { expect, it } from 'vitest';
import { solveExactFlow } from './exact-max-flow.js';
import { baseline, loadCase } from './optimization-fixtures.js';

it.each([[5, 1], [50, 5], [100, 20], [500, 20], [500, 30]])('matches or beats both baselines at %i Employees and %i Skills', (n, m) => {
  for (const dense of [false, true]) {
    const input = loadCase(n, m, dense);
    const capacity = input.capacity.map(value => Math.round(Number(value) * 10));
    const demand = input.demand.map(value => Math.round(Number(value) * 10));
    const { totals } = solveExactFlow(input);
    const fulfilled = Number(totals.fulfilledUnits) * 10 ** (totals.unitExponent + 1);
    expect(fulfilled).toBeGreaterThanOrEqual(baseline(capacity, demand, input.eligible as number[][], false));
    expect(fulfilled).toBeGreaterThanOrEqual(baseline(capacity, demand, input.eligible as number[][], true));
  }
});
