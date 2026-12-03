import type { FlowInput } from './exact-max-flow.js';

export const fixtures = [
  { capacity: ['4e0', '4e0'], demand: ['4e0', '4e0'], eligible: [[0, 1], [0]] },
  { capacity: ['6e0', '3e0', '1e0', '1e0'], demand: ['4e0', '6e0'], eligible: [[0, 1], [0, 2, 3]] },
  { capacity: ['3e0', '3e0'], demand: ['6e0'], eligible: [[0, 1]] },
];

function random(seed: number) {
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0);
}

export function generatedCases() {
  const next = random(701005);
  return Array.from({ length: 64 }, () => {
    const n = 1 + next() % 3;
    const m = 1 + next() % 3;
    const capacity = Array.from({ length: n }, () => next() % 4);
    const demand = Array.from({ length: m }, () => 1 + next() % 4);
    const eligible = demand.map(() => [] as number[]);
    capacity.forEach((_, i) => demand.forEach((__, j) => {
      if (next() % 5 < 3) eligible[j].push(i);
    }));
    return { capacity, demand, eligible };
  });
}

export function loadCase(employees: number, skills: number, dense: boolean): FlowInput {
  const next = random(702005);
  const hours = (value: number) => value % 10 === 0 ? (value / 10) + 'e0' : value + 'e-1';
  const capacity = Array.from({ length: employees }, () => hours(1 + next() % 80));
  const demand = Array.from({ length: skills }, () => hours(1 + next() % 100));
  const eligible = demand.map(() => [] as number[]);
  capacity.forEach((_, i) => demand.forEach((__, j) => {
    const edge = next() % 5 === 0;
    if (dense || edge) eligible[j].push(i);
  }));
  return { capacity, demand, eligible };
}

export function baseline(capacity: number[], demand: number[], eligible: number[][], scarcity: boolean) {
  const left = [...capacity];
  const order = demand.map((_, j) => j);
  const count = (j: number) => eligible[j].filter(i => capacity[i] > 0).length;
  if (scarcity) order.sort((a, b) => count(a) - count(b) || a - b);
  let total = 0;
  for (const j of order) {
    let remaining = demand[j];
    while (remaining > 0) {
      const first = eligible[j].filter(i => left[i] > 0)
        .sort((a, b) => Math.min(left[b], remaining) - Math.min(left[a], remaining) || a - b)[0];
      if (first === undefined) break;
      const used = Math.min(remaining, left[first]);
      left[first] -= used;
      remaining -= used;
      total += used;
    }
  }
  return total;
}

export function exhaustive(capacity: number[], demand: number[], eligible: number[][]) {
  const pairs = eligible.flatMap((indices, j) => indices.map(i => [i, j]));
  let total = -1;
  let vector: number[] = [];
  const visit = (k: number, sum: number, values: number[]) => {
    if (k === pairs.length) {
      // Descending enumeration visits the lexicographically greatest tied result first.
      if (sum > total) { total = sum; vector = [...values]; }
      return;
    }
    const [i, j] = pairs[k];
    for (let hours = Math.min(capacity[i], demand[j]); hours >= 0; hours--) {
      capacity[i] -= hours;
      demand[j] -= hours;
      values.push(hours);
      visit(k + 1, sum + hours, values);
      values.pop();
      capacity[i] += hours;
      demand[j] += hours;
    }
  };
  visit(0, 0, []);
  return { total, vector };
}
