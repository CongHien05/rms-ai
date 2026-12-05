import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource, type EntityManager } from 'typeorm';
import {
  addHours, decimalFromNumber, decimalText, parseDecimalHours, parsePositiveSupport, subtractHours,
} from './decimal-hours.js';
import type { DecimalHours } from './decimal-hours.js';

export type Capacity = {
  weekStart: string;
  declaredHoursExact: string | null;
  allocatedHoursExact: string;
  remainingHoursExact: string | null;
  status: 'MISSING' | 'AVAILABLE' | 'EXHAUSTED' | 'OVER_ALLOCATED';
};

type CapacityRow = { id: string; weekStart: string; declaredHoursExact: string | null; revision: number | null; hours: string | null };
export type CapacityEntry = {
  capacity: Capacity;
  revision: number | null;
  allocated: DecimalHours;
  declared: DecimalHours | null;
};

export function readCapacity(weekStart: string, exact: string | null, allocations: string[]): Capacity {
  return readEntry(weekStart, exact, null, allocations).capacity;
}

function readEntry(weekStart: string, exact: string | null, revision: number | null, allocations: string[]): CapacityEntry {
  let total = decimalFromNumber(0);
  for (const value of allocations) {
    const amount = parsePositiveSupport(value);
    if (!amount) throw new Error('Invalid committed allocation amount.');
    total = addHours(total, amount);
  }
  const allocatedHoursExact = decimalText(total);
  if (exact === null) {
    return { revision, allocated: total, declared: null,
      capacity: { weekStart, declaredHoursExact: null, allocatedHoursExact, remainingHoursExact: null, status: 'MISSING' } };
  }
  const declared = parseDecimalHours(exact);
  if (!declared || declared.coefficient < 0n) throw new Error('Invalid committed declaration amount.');
  const remaining = subtractHours(declared, total);
  return { revision, allocated: total, declared, capacity: {
    weekStart, declaredHoursExact: exact, allocatedHoursExact,
    remainingHoursExact: decimalText(remaining),
    status: remaining.coefficient < 0n ? 'OVER_ALLOCATED' : remaining.coefficient === 0n ? 'EXHAUSTED' : 'AVAILABLE',
  } };
}

@Injectable()
export class RemainingAvailabilityService {
  constructor(@InjectDataSource() private readonly database: DataSource) {}

  async forEmployees(ids: readonly string[], weekStart: string, manager = this.database.manager) {
    const entries = await this.forWeekEntries(weekStart, manager, ids);
    return new Map([...entries].map(([id, entry]) => [id, entry.capacity]));
  }

  async forWeekEntries(weekStart: string, manager: EntityManager, ids?: readonly string[]) {
    return (await this.loadWeeks([weekStart], manager, ids)).get(weekStart)!;
  }

  async loadWeeks(weeks: readonly string[], manager: EntityManager, ids?: readonly string[]) {
    const entries = new Map(weeks.map((week) => [week, new Map<string, CapacityEntry>()]));
    if (!weeks.length || ids?.length === 0) return entries;
    const weekColumns = weeks.map(() => 'SELECT CAST(? AS DATE) AS weekStart').join(' UNION ALL ');
    const rows = await manager.query(
      `SELECT e.id, DATE_FORMAT(w.weekStart, '%Y-%m-%d') AS weekStart,
        d.declaredHoursExact, d.revision, a.hoursExact AS hours
      FROM employees e CROSS JOIN (${weekColumns}) w
      LEFT JOIN employee_availability d ON d.employeeId = e.id AND d.weekStart = w.weekStart
      LEFT JOIN project_allocations a ON a.employeeId = e.id AND a.weekStart = w.weekStart
      ${ids ? 'WHERE e.id IN (?)' : ''}`, ids ? [...weeks, ids] : [...weeks],
    ) as CapacityRow[];
    const groups = new Map<string, { row: CapacityRow; amounts: string[] }>();
    for (const row of rows) {
      const key = `${row.id}:${row.weekStart}`;
      let entry = groups.get(key);
      if (!entry) {
        entry = { row, amounts: [] };
        groups.set(key, entry);
      }
      if (row.hours !== null) entry.amounts.push(row.hours);
    }
    for (const { row, amounts } of groups.values()) {
      entries.get(row.weekStart)!.set(row.id, readEntry(row.weekStart, row.declaredHoursExact, row.revision, amounts));
    }
    return entries;
  }

  async forEmployee(id: string, weekStart: string, manager?: EntityManager) {
    return (await this.forEmployees([id], weekStart, manager)).get(id);
  }

  async entryForEmployee(id: string, weekStart: string, manager: EntityManager) {
    return (await this.forWeekEntries(weekStart, manager, [id])).get(id);
  }
}
