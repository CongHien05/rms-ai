import {
  decimalText, parsePositiveSupport, type DecimalHours,
} from '../../employees/decimal-hours.js';

export type FlowInput = {
  capacity: readonly string[];
  demand: readonly string[];
  /** Employee indices per Skill, sorted in the approved tie-break order. */
  eligible: readonly (readonly number[])[];
};

type Edge = { from: number; to: number; reverse: Edge; left: bigint; capacity: bigint; frozen: boolean };
const min = (a: bigint, b: bigint) => a < b ? a : b;

class Network {
  readonly graph: Edge[][];
  private readonly level: Int32Array;
  private readonly cursor: Int32Array;
  private readonly queue: Int32Array;

  constructor(nodes: number, private readonly checkpoint: () => void) {
    this.graph = Array.from({ length: nodes }, () => []);
    this.level = new Int32Array(nodes);
    this.cursor = new Int32Array(nodes);
    this.queue = new Int32Array(nodes);
  }

  add(from: number, to: number, capacity: bigint): Edge {
    const forward = { from, to, left: capacity, capacity, frozen: false } as Edge;
    const reverse = { from: to, to: from, left: 0n, capacity: 0n, frozen: false, reverse: forward };
    forward.reverse = reverse;
    this.graph[from].push(forward);
    this.graph[to].push(reverse);
    return forward;
  }

  push(edge: Edge, amount: bigint) {
    edge.left -= amount;
    edge.reverse.left += amount;
  }

  reachable(source: number, respectFrozen: boolean) {
    this.level.fill(-1);
    this.level[source] = 0;
    this.queue[0] = source;
    let tail = 1;
    for (let head = 0; head < tail; head++) {
      const node = this.queue[head];
      for (const edge of this.graph[node]) {
        if ((!respectFrozen || !edge.frozen) && edge.left > 0n && this.level[edge.to] === -1) {
          this.level[edge.to] = this.level[node] + 1;
          this.queue[tail++] = edge.to;
        }
      }
    }
    return this.level;
  }

  private send(node: number, sink: number, limit: bigint): bigint {
    if (node === sink) return limit;
    const edges = this.graph[node];
    for (; this.cursor[node] < edges.length; this.cursor[node]++) {
      const edge = edges[this.cursor[node]];
      if (edge.frozen || edge.left === 0n || this.level[edge.to] !== this.level[node] + 1) continue;
      const amount = this.send(edge.to, sink, min(limit, edge.left));
      if (amount === 0n) continue;
      this.push(edge, amount);
      return amount;
    }
    return 0n;
  }

  maximize(source: number, sink: number, limit: bigint) {
    let total = 0n;
    while (total < limit && this.reachable(source, true)[sink] !== -1) {
      this.cursor.fill(0);
      for (;;) {
        this.checkpoint();
        const sent = this.send(source, sink, limit - total);
        total += sent;
        if (sent === 0n || total === limit) break;
      }
    }
    return total;
  }
}

function exactUnits(value: bigint, exponent: number) {
  if (value === 0n) return '0';
  const digits = value.toString();
  const coefficient = digits.replace(/0+$/, '');
  return decimalText({ coefficient: BigInt(coefficient), exponent: exponent + digits.length - coefficient.length });
}

export function solveExactFlow(input: FlowInput, checkpoint = () => {}) {
  const read = (value: string): DecimalHours => {
    if (value === '0') return { coefficient: 0n, exponent: 0 };
    const parsed = parsePositiveSupport(value);
    if (!parsed) throw new Error('Invalid flow hours.');
    return parsed;
  };
  const capacity = input.capacity.map(read);
  const demand = input.demand.map(read);
  const unitExponent = demand.concat(capacity).reduce(
    (least, value) => value.coefficient > 0n ? Math.min(least, value.exponent) : least, 308,
  );
  const asUnits = (value: DecimalHours) => value.coefficient === 0n
    ? 0n : value.coefficient * (10n ** BigInt(value.exponent - unitExponent));
  const capacityUnits = capacity.map(asUnits);
  const demandUnits = demand.map(asUnits);
  const source = 0;
  const skillOffset = capacity.length + 1;
  const sink = skillOffset + demand.length;
  const network = new Network(sink + 1, checkpoint);
  const employeeEdges = capacityUnits.map((value, i) => network.add(source, i + 1, value));
  const skillEdges = demandUnits.map((value, j) => network.add(skillOffset + j, sink, value));
  const pairs = input.eligible.map((employees, j) => employees.map(i => ({
    i, edge: network.add(i + 1, skillOffset + j, min(capacityUnits[i], demandUnits[j])),
  })));
  const requested = demandUnits.reduce((total, value) => total + value, 0n);
  const fulfilled = network.maximize(source, sink, requested);
  const employeeFixed = capacity.map(() => 0n);
  const skillFixed = demand.map(() => 0n);

  // Increasing a pair while preserving the objective requires a residual
  // cycle. Freeze earlier pairs to choose the lexicographic maximum.
  for (const [j, items] of pairs.entries()) {
    for (const { i, edge } of items) {
      checkpoint();
      edge.frozen = edge.reverse.frozen = true;
      const current = edge.reverse.left;
      const ceiling = min(capacityUnits[i] - employeeFixed[i], demandUnits[j] - skillFixed[j]);
      const limit = min(edge.left, ceiling - current);
      if (limit > 0n) network.push(edge, network.maximize(edge.to, edge.from, limit));
      employeeFixed[i] += edge.reverse.left;
      skillFixed[j] += edge.reverse.left;
    }
  }

  const reachable = network.reachable(source, false);
  let cut = 0n;
  const balance = Array.from({ length: sink + 1 }, () => 0n);
  for (const edges of network.graph) {
    for (const edge of edges) {
      if (edge.capacity === 0n) continue;
      const flow = edge.reverse.left;
      if (flow < 0n || flow > edge.capacity || edge.left + flow !== edge.capacity) {
        throw new Error('Invalid flow capacity.');
      }
      balance[edge.from] -= flow;
      balance[edge.to] += flow;
      if (reachable[edge.from] >= 0 && reachable[edge.to] < 0) cut += edge.capacity;
    }
  }
  if (reachable[sink] >= 0 || cut !== fulfilled || balance[source] !== -fulfilled ||
      balance[sink] !== fulfilled || balance.slice(1, sink).some(value => value !== 0n) ||
      employeeEdges.some((edge, i) => edge.reverse.left !== employeeFixed[i]) ||
      skillEdges.some((edge, j) => edge.reverse.left !== skillFixed[j])) {
    throw new Error('Invalid maximum flow certificate.');
  }
  checkpoint();
  return {
    totals: { unitExponent, fulfilledUnits: fulfilled.toString(), unmetUnits: (requested - fulfilled).toString() },
    skills: pairs.map((items, j) => ({
      fulfilledHoursExact: exactUnits(skillFixed[j], unitExponent),
      unmetHoursExact: exactUnits(demandUnits[j] - skillFixed[j], unitExponent),
      suggestions: items.filter(({ edge }) => edge.reverse.left > 0n)
        .map(({ i, edge }) => ({ employeeIndex: i, supportHoursExact: exactUnits(edge.reverse.left, unitExponent) })),
    })),
  };
}

export type FlowResult = ReturnType<typeof solveExactFlow>;
