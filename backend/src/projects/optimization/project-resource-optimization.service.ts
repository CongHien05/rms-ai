import { HttpException, Injectable } from '@nestjs/common';
import { decimalFromNumber, decimalText, parsePositiveSupport, projectHoursNumber } from '../../employees/decimal-hours.js';
import { ProjectsService } from '../projects.service.js';
import { issueRecommendationProof, recommendationKey } from '../recommendation-context.js';
import { OptimizationInputService } from './optimization-input.service.js';
import { optimizationError } from './optimization-limits.js';
import { OptimizationWorkerService } from './optimization-worker.service.js';
import { normalizeDemands, type ResourceOptimizationDto } from './resource-optimization.dto.js';

function roundTrip(exact: string) {
  const value = parsePositiveSupport(exact);
  if (!value) return null;
  const numeric = projectHoursNumber(value, true);
  return numeric > 0 && decimalText(decimalFromNumber(numeric)) === exact ? numeric : null;
}

@Injectable()
export class ProjectResourceOptimizationService {
  constructor(
    private readonly projects: ProjectsService,
    private readonly inputs: OptimizationInputService,
    private readonly workers: OptimizationWorkerService,
  ) {}

  async optimize(projectId: string, accountId: string, input: ResourceOptimizationDto) {
    const project = await this.projects.requireOwned(projectId, accountId);
    const demands = normalizeDemands(input);
    const { weekStart } = input;
    const skillIds = [...demands.keys()];
    return this.workers.admit(accountId, async () => {
      try {
        const { employees, bySkill } = await this.inputs.read(skillIds, weekStart);
        const capacity = employees.map(employee => {
          const available = employee.capacity;
          if (available?.status !== 'AVAILABLE') return '0';
          if (!available.remainingHoursExact) throw new Error('Available hours are missing.');
          return available.remainingHoursExact;
        });
        const graph = {
          demand: [...demands.values()],
          capacity,
          eligible: skillIds.map(id => (bySkill.get(id) ?? []).filter(i => capacity[i] !== '0')),
        };
        const { totals, skills } = await this.workers.solve(graph);
        await this.projects.requireOwned(project.id, accountId);
        const key = recommendationKey();
        return {
          projectId: project.id, weekStart, totals, optimality: 'TOTAL_FULFILLED_HOURS' as const,
          skills: skillIds.map((skillId, j) => {
            const indices = bySkill.get(skillId) ?? [];
            const dataStates = indices.length
              ? [...new Set(indices.map(i => employees[i].capacity?.status ?? 'MISSING'))].sort()
              : ['NO_ELIGIBLE_EMPLOYEE'];
            const requestedHoursExact = graph.demand[j];
            const requiredHours = roundTrip(requestedHoursExact);
            const { suggestions, ...hours } = skills[j];
            return {
              skillId, requestedHoursExact, ...hours, dataStates,
              suggestions: suggestions.map(({ employeeIndex, supportHoursExact }) => {
                const employee = employees[employeeIndex];
                const supportHours = roundTrip(supportHoursExact);
                const whatIfContext = requiredHours === null || supportHours === null
                  ? { status: 'unavailable', code: 'EXACT_HOURS_UNSUPPORTED' }
                  : key
                    ? { status: 'available', requiredHours, supportHours, recommendationContext: issueRecommendationProof(key, {
                      projectId: project.id, employeeId: employee.id, skillId, weekStart, requiredHours,
                    }) }
                    : { status: 'unavailable', code: 'SIGNING_UNAVAILABLE' };
                return {
                  employeeId: employee.id, displayName: employee.displayName,
                  availableHoursExact: graph.capacity[employeeIndex], supportHoursExact, whatIfContext,
                };
              }),
            };
          }),
        };
      } catch (error) {
        if (error instanceof HttpException) throw error;
        throw optimizationError('OPTIMIZATION_UNAVAILABLE');
      }
    });
  }
}
