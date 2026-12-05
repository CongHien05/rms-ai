import { BadRequestException, HttpException, Injectable, ServiceUnavailableException } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { getAvailabilityWeek, isStoredWeekStart } from '../employees/availability-week.js';
import { RemainingAvailabilityService } from '../employees/remaining-availability.service.js';
import { forbidden, type Principal } from './auth-policy.js';

function queryInteger(value: unknown, fallback: number, min: number, max: number) {
  if (value === undefined) return fallback;
  if (typeof value !== 'string' || !/^\d{1,10}$/.test(value) || Number(value) < min || Number(value) > max) {
    throw new BadRequestException('Phân trang không hợp lệ.');
  }
  return Number(value);
}

export function parsePersonalAllocationsQuery(query: Record<string, unknown>) {
  if (Object.keys(query).some(key => !['weekStart', 'limit', 'offset'].includes(key))) {
    throw new BadRequestException('Tham số phân bổ cá nhân không hợp lệ.');
  }
  const weekStart = query.weekStart === undefined ? getAvailabilityWeek().weekStart : query.weekStart;
  if (typeof weekStart !== 'string' || !isStoredWeekStart(weekStart)) {
    throw new BadRequestException('Tuần phải bắt đầu bằng ngày thứ Hai hợp lệ.');
  }
  return {
    weekStart,
    limit: queryInteger(query.limit, 20, 1, 100),
    offset: queryInteger(query.offset, 0, 0, 2147483647),
  };
}

type AllocationItem = { projectName: string; skillName: string; weekStart: string; hoursExact: string };

@Injectable()
export class DevAllocationsService {
  constructor(
    @InjectDataSource() private readonly database: DataSource,
    private readonly availability: RemainingAvailabilityService,
  ) {}

  async read(principal: Principal, query: Record<string, unknown>) {
    const { role, employeeId } = principal;
    if (role !== 'DEV' || !employeeId) throw forbidden();
    const { weekStart, limit, offset } = parsePersonalAllocationsQuery(query);
    try {
      return await this.database.transaction('REPEATABLE READ', async manager => {
        const capacity = await this.availability.forEmployee(employeeId, weekStart, manager);
        if (!capacity) throw forbidden();
        const rows = await manager.query(
          `SELECT p.name AS projectName, s.name AS skillName,
            DATE_FORMAT(a.weekStart, '%Y-%m-%d') AS weekStart, a.hoursExact
           FROM project_allocations a
           JOIN projects p ON p.id = a.projectId
           JOIN skills s ON s.id = a.skillId
           WHERE a.employeeId = ? AND a.weekStart = ?
           ORDER BY a.appliedAt DESC, a.id DESC LIMIT ? OFFSET ?`,
          [employeeId, weekStart, limit + 1, offset],
        ) as AllocationItem[];
        return { capacity, items: rows.slice(0, limit), hasMore: rows.length > limit };
      });
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw new ServiceUnavailableException('Không tải được phân bổ cá nhân.');
    }
  }
}
