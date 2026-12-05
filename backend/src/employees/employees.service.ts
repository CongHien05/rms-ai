import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { Repository } from 'typeorm';
import type { SkillResponse } from '../skills/skills.service.js';
import { availabilityHorizon, getAvailabilityWeek, isEditableAvailabilityWeek, isStoredWeekStart, shiftAvailabilityDate } from './availability-week.js';
import { Employee } from './employee.entity.js';
import { RemainingAvailabilityService, type Capacity } from './remaining-availability.service.js';
import { summarizeResourceWeek } from './resource-planning-summary.js';

export interface EmployeeResponse {
  id: string;
  displayName: string;
}

export interface EmployeeAvailabilityResponse {
  weekStart: string;
  weekEnd: string;
  currentWeekStart: string;
  lastEditableWeekStart: string;
  editable: boolean;
  employees: (EmployeeResponse & {
    skills: SkillResponse[];
    availability: { weekStart: string; hours: number } | null;
    capacity: Capacity;
    revision: number | null;
  })[];
}

@Injectable()
export class EmployeesService {
  constructor(
    @InjectRepository(Employee)
    private readonly employeesRepository: Repository<Employee>,
    private readonly availability: RemainingAvailabilityService,
  ) {}

  async create(displayName: string): Promise<EmployeeResponse> {
    const normalizedDisplayName = displayName.trim();

    if (!normalizedDisplayName) {
      throw new BadRequestException(
        'Tên hiển thị của Employee không được để trống.',
      );
    }

    const employee = this.employeesRepository.create({
      displayName: normalizedDisplayName,
    });
    return this.toResponse(await this.employeesRepository.save(employee));
  }

  async findAll(): Promise<EmployeeResponse[]> {
    const employees = await this.employeesRepository.find();
    return employees.map((employee) => this.toResponse(employee));
  }

  async findAvailability(selected?: string): Promise<EmployeeAvailabilityResponse> {
    const horizon = availabilityHorizon(getAvailabilityWeek().weekStart);
    const weekStart = selected ?? horizon.currentWeekStart;
    const weekEnd = shiftAvailabilityDate(weekStart, 6);
    return this.employeesRepository.manager.transaction('REPEATABLE READ', async manager => {
      const employees = await manager.getRepository(Employee).find({
        relations: { employeeSkills: { skill: true } },
        order: { displayName: 'ASC', id: 'ASC' },
      });
      const entries = await this.availability.forWeekEntries(weekStart, manager, employees.map(({ id }) => id));
      const missingIds = employees.filter(({ id }) => entries.get(id)?.revision === null).map(({ id }) => id);
      const fallbacks = missingIds.length ? await manager.query(`SELECT employeeId, weekStart, declaredHoursExact FROM (
        SELECT employeeId, DATE_FORMAT(weekStart, '%Y-%m-%d') AS weekStart, declaredHoursExact,
        ROW_NUMBER() OVER (PARTITION BY employeeId ORDER BY (weekStart <= ?) DESC,
          CASE WHEN weekStart <= ? THEN weekStart END DESC, weekStart ASC) AS preference
        FROM employee_availability WHERE employeeId IN (?)
      ) ranked WHERE preference = 1`, [weekStart, weekStart, missingIds]) as
        { employeeId: string; weekStart: string; declaredHoursExact: string }[] : [];
      const projection = new Map(fallbacks.map((row) => [row.employeeId, row]));
      return {
        weekStart, weekEnd, ...horizon, editable: isEditableAvailabilityWeek(weekStart, horizon),
        employees: employees.map((employee) => {
          const entry = entries.get(employee.id);
          if (!entry) throw new Error('Weekly capacity row missing in the roster snapshot.');
          const { capacity, revision } = entry;
          const older = projection.get(employee.id);
          const availability = capacity.declaredHoursExact !== null
            ? { weekStart, hours: Number(capacity.declaredHoursExact) }
            : older ? { weekStart: older.weekStart, hours: Number(older.declaredHoursExact) } : null;
          if (availability && !Number.isFinite(availability.hours)) throw new Error('Invalid availability projection.');
          return {
            ...this.toResponse(employee),
            skills: employee.employeeSkills.map(({ skill }) => ({ id: skill.id, name: skill.name }))
              .sort((left, right) => left.name.localeCompare(right.name, 'vi')),
            availability, capacity, revision,
          };
        }),
      };
    });
  }

  async availabilitySummary(from?: string) {
    return this.employeesRepository.manager.transaction('REPEATABLE READ', async manager => {
      const asOf = new Date();
      const horizon = availabilityHorizon(getAvailabilityWeek(asOf).weekStart);
      const first = from ?? horizon.currentWeekStart;
      const weekStarts = [0, 7, 14, 21].map(days => shiftAvailabilityDate(first, days));
      if (first > horizon.currentWeekStart || weekStarts.some(week => !isStoredWeekStart(week))) {
        throw new BadRequestException('Dải báo cáo phải bắt đầu trong tuần hiện tại hoặc trước đó.');
      }
      const weeks = await this.availability.loadWeeks(weekStarts, manager);
      return {
        asOf: asOf.toISOString(), ...horizon,
        weeks: [...weeks].map(([weekStart, entries]) => ({
          weekStart, weekEnd: shiftAvailabilityDate(weekStart, 6), editable: isEditableAvailabilityWeek(weekStart, horizon),
          ...summarizeResourceWeek(entries.values()),
        })),
      };
    });
  }

  async findAvailabilityForSkill(
    skillId: string,
  ): Promise<EmployeeResponse[]> {
    return this.employeesRepository.find({
      select: {
        id: true,
        displayName: true,
      },
      where: { employeeSkills: { skillId } },
    });
  }

  async findSimulationAvailability(employeeId: string, skillId: string) {
    const employee = await this.employeesRepository.findOne({
      where: { id: employeeId },
      relations: { employeeSkills: true },
      relationLoadStrategy: 'join',
    });
    if (!employee) throw new NotFoundException('Không tìm thấy Employee.');
    return {
      matchesSkill: employee.employeeSkills.some(
        (link) => link.skillId === skillId,
      ),
    };
  }

  async findOne(employeeId: string): Promise<EmployeeResponse> {
    const employee = await this.employeesRepository.findOneBy({
      id: employeeId,
    });

    if (!employee) {
      throw new NotFoundException('Không tìm thấy Employee.');
    }

    return this.toResponse(employee);
  }

  private toResponse(employee: Employee): EmployeeResponse {
    return { id: employee.id, displayName: employee.displayName };
  }
}
