import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { cpus, totalmem, release, platform } from 'node:os';
import { loadCase, baseline, fixtures } from '../../dist/projects/optimization/optimization-fixtures.js';
import { OptimizationWorkerService } from '../../dist/projects/optimization/optimization-worker.service.js';

const sizes = [[5, 1], [50, 5], [100, 20], [500, 20], [500, 30]];
const worker = new OptimizationWorkerService();
const started = performance.now();
const data = [];
const hash = createHash('sha256');
for (const [employees, skills] of sizes) {
  for (const dense of [false, true]) {
    const graph = loadCase(employees, skills, dense);
    hash.update(JSON.stringify(graph));
    const eligible = graph.eligible;
    const capacity = graph.capacity.map(value => Math.round(Number(value) * 10));
    const demand = graph.demand.map(value => Math.round(Number(value) * 10));
    const sequential = baseline(capacity, demand, eligible, false);
    const scarcity = baseline(capacity, demand, eligible, true);
    const times = [];
    const warmup = 10;
    const samples = 50;
    let objective;
    for (let i = 0; i < warmup + samples; i++) {
      const start = performance.now();
      const { totals } = await worker.solve(graph);
      const time = performance.now() - start;
      const units = Number(totals.fulfilledUnits) * 10 ** (totals.unitExponent + 1);
      assert.ok(units >= sequential && units >= scarcity);
      objective = units;
      if (i >= warmup) times.push(time);
    }
    times.sort((a, b) => a - b);
    const quantile = n => Number(times[Math.ceil(n * times.length) - 1].toFixed(2));
    const result = {
      employees, skills, dense, edges: eligible.flat().length, warmup, samples,
      p50: quantile(.5), p95: quantile(.95), max: quantile(1),
      sequential, scarcity, objective, unitHours: .1,
    };
    data.push(result);
    console.log(JSON.stringify(result));
  }
}
await worker.onModuleDestroy();
const pass = data.every(row => row.p95 <= 500);
console.log(JSON.stringify({
  node: process.version, icu: process.versions.icu, os: platform(), release: release(),
  cpu: cpus()[0]?.model, logicalCpus: cpus().length, ramBytes: totalmem(),
  fixtureHash: hash.digest('hex'), fixedFixtures: fixtures.length,
  p95TargetMs: 500, pass,
  durationMs: Math.round(performance.now() - started),
}));
if (!pass) process.exitCode = 1;
