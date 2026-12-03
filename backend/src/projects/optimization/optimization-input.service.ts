import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { RemainingAvailabilityService } from '../../employees/remaining-availability.service.js';
import { optimizationError, optimizationLimits } from './optimization-limits.js';

type EmployeeRow = { id: string; displayName: string };
type SkillLink = { employeeId: string; skillId: string };
const names = new Intl.Collator('vi');
const compareId = (a: string, b: string) => a < b ? -1 : a > b ? 1 : 0;

@Injectable()
export class OptimizationInputService {
  constructor(
    @InjectDataSource() private readonly database: DataSource,
    private readonly availability: RemainingAvailabilityService,
  ) {}

  read(skillIds: string[], weekStart: string) {
    return this.database.transaction('REPEATABLE READ', async manager => {
      const skills = await manager.query('SELECT id FROM skills WHERE id IN (?)', [skillIds]) as { id: string }[];
      if (skills.length !== skillIds.length) throw new BadRequestException('Kỹ năng không còn khả dụng.');
      const employees = await manager.query(
        `SELECT e.id, e.displayName FROM employees e
         WHERE EXISTS (SELECT 1 FROM employee_skills es WHERE es.employeeId = e.id AND es.skillId IN (?))
         LIMIT ?`, [skillIds, optimizationLimits.employees + 1],
      ) as EmployeeRow[];
      if (employees.length > optimizationLimits.employees) throw optimizationError('OPTIMIZATION_LIMIT_EXCEEDED');
      const ids = employees.map(({ id }) => id);
      const links = ids.length ? await manager.query(
        'SELECT employeeId, skillId FROM employee_skills WHERE employeeId IN (?) AND skillId IN (?) LIMIT ?',
        [ids, skillIds, optimizationLimits.edges + 1],
      ) as SkillLink[] : [];
      if (links.length > optimizationLimits.edges) throw optimizationError('OPTIMIZATION_LIMIT_EXCEEDED');
      const capacities = await this.availability.forEmployees(ids, weekStart, manager);
      employees.sort((a, b) => names.compare(a.displayName.normalize('NFC'), b.displayName.normalize('NFC')) || compareId(a.id.toLowerCase(), b.id.toLowerCase()));
      const indexes = new Map(employees.map(({ id }, index) => [id.toLowerCase(), index]));
      const bySkill = new Map(skillIds.map(id => [id, [] as number[]]));
      for (const link of links) {
        const index = indexes.get(link.employeeId.toLowerCase());
        if (index !== undefined) bySkill.get(link.skillId.toLowerCase())?.push(index);
      }
      for (const indices of bySkill.values()) indices.sort((a, b) => a - b);
      return {
        employees: employees.map(employee => ({
          ...employee, id: employee.id.toLowerCase(), capacity: capacities.get(employee.id),
        })),
        bySkill,
      };
    });
  }
}
