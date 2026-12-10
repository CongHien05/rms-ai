import {
  BadRequestException, ConflictException, HttpException, Injectable, ServiceUnavailableException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource, In, QueryFailedError, type EntityManager } from 'typeorm';
import { forbidden, unauthenticated, type Principal } from '../../auth/auth-policy.js';
import type { UserAccount } from '../../auth/user-account.entity.js';
import { EmployeeSkill } from '../../employee-skills/employee-skill.entity.js';
import { Employee } from '../../employees/employee.entity.js';
import { decimalFromNumber, decimalText, parseDecimalHours, parsePositiveSupport } from '../../employees/decimal-hours.js';
import { RemainingAvailabilityService } from '../../employees/remaining-availability.service.js';
import { ProjectAllocation } from '../allocations/project-allocation.entity.js';
import { calculateExactImpact } from '../project-hours.js';
import { decisionKey, decisionReferenceDigest, matchesDecisionReference, verifyDecisionEvidence } from '../decision-context.js';
import { closedLoopDemo, originFresh, type AiTaskOrigin } from '../ai-task-origin.js';
import { hasAiAllocationConflict, lockAiAccounts, lockFreshAiTask, matchesAiCapacity } from '../ai-task-write-context.js';
import { ProjectsService } from '../projects.service.js';
import type { ProjectDecisionHistoryDto } from './dto/project-decision-history.dto.js';
import type { ProjectDecisionDto } from './dto/project-decision.dto.js';
import { PMDecision, type DecisionResponse, type DecisionSnapshot } from './pm-decision.entity.js';
import { aiRemainingSemantics, DecisionAvailabilityEvidence, remainingSemantics } from './decision-availability-evidence.entity.js';

function invalidEvidence() {
  return new BadRequestException({
    statusCode: 400, code: 'INVALID_SIMULATION_EVIDENCE', message: 'Bằng chứng không hợp lệ. Hãy mô phỏng lại.',
  });
}

function unavailable() {
  return new ServiceUnavailableException({
    statusCode: 503, code: 'DECISION_UNAVAILABLE', message: 'Chưa thể xử lý quyết định. Vui lòng thử lại.',
  });
}

function staleSimulation() {
  return new ConflictException({
    statusCode: 409, code: 'STALE_SIMULATION', message: 'Dữ liệu đã thay đổi. Hãy mô phỏng lại.',
  });
}

function response(row: DecisionResponse): DecisionResponse {
  const { id, simulationId, projectId, pmAccountId, decision, decidedAt, snapshot, expectedImpact } = row;
  return { id, simulationId, projectId, pmAccountId, decision, decidedAt, snapshot, expectedImpact };
}

function duplicate(error: unknown) {
  return error instanceof QueryFailedError &&
    'errno' in error.driverError && error.driverError.errno === 1062;
}

@Injectable()
export class ProjectDecisionsService {
  constructor(
    @InjectDataSource() private readonly database: DataSource,
    private readonly projects: ProjectsService,
    private readonly availability: RemainingAvailabilityService,
  ) {}

  async record(projectId: string, pmAccountId: string, input: ProjectDecisionDto, principal?: Principal) {
    try {
      return await this.recordTransaction(projectId, pmAccountId, input, false, principal);
    } catch (error) {
      if (duplicate(error)) {
        try {
          return await this.recordTransaction(projectId, pmAccountId, input, true, principal);
        } catch (reconciliationError) {
          if (reconciliationError instanceof HttpException) throw reconciliationError;
          throw unavailable();
        }
      }
      if (error instanceof HttpException) throw error;
      throw unavailable();
    }
  }

  async history(projectId: string, pmAccountId: string, page: ProjectDecisionHistoryDto) {
    try {
      return await this.database.transaction('READ COMMITTED', async (manager) => {
        await this.authorize(manager, projectId, pmAccountId, 'pessimistic_read');
        const rows = await manager.getRepository(PMDecision).find({
          where: { projectId }, order: { decidedAt: 'DESC', id: 'DESC' },
          skip: page.offset, take: page.limit + 1,
        });
        const pageRows = rows.slice(0, page.limit);
        const ids = pageRows.map(({ id }) => id);
        const [evidence, allocations] = ids.length
          ? await Promise.all([
            manager.getRepository(DecisionAvailabilityEvidence).findBy({ decisionId: In(ids) }),
            manager.getRepository(ProjectAllocation).findBy({ projectId, decisionId: In(ids) }),
          ]) : [[], []];
        const exactById = new Map(evidence.map((row) => [row.decisionId, row]));
        const applied = new Set(allocations.map((row) => row.decisionId));
        const items = pageRows.map((row) => {
          const provenance = exactById.get(row.id);
          const exact = provenance && [remainingSemantics, aiRemainingSemantics].includes(provenance.semantics) ? {
            availableHoursExact: provenance.availableHoursExact, supportHoursExact: provenance.supportHoursExact,
          } : undefined;
          const available = exact && parseDecimalHours(exact.availableHoursExact);
          const support = exact && parsePositiveSupport(exact.supportHoursExact);
          const expectedImpactExact = available && support &&
            calculateExactImpact(decimalFromNumber(row.snapshot.requiredHours), support, available)?.exact;
          return {
            ...response(row),
            allocationState: applied.has(row.id) ? 'APPLIED' : row.decision === 'ACCEPT' && exact ? 'ACCEPTED' : 'UNAVAILABLE',
            ...(exact && { snapshotExact: exact }),
            ...(expectedImpactExact && { expectedImpactExact }),
          };
        });
        return { items, hasMore: rows.length > page.limit };
      });
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw unavailable();
    }
  }

  private recordTransaction(projectId: string, pmAccountId: string, input: ProjectDecisionDto,
    reconcile: boolean, principal?: Principal) {
    const key = decisionKey();
    const verified = key && verifyDecisionEvidence(key, input.simulationToken);
    const origin = !reconcile && verified && verified.simulationId === input.simulationId &&
      verified.pmAccountId === pmAccountId && verified.projectId === projectId ? verified.taskContext : undefined;
    return this.database.transaction('READ COMMITTED', async (manager) => {
      let dev: UserAccount | undefined;
      if (origin) {
        dev = await lockAiAccounts(manager, pmAccountId, origin.devAccountId, principal);
        await this.projects.requireOwned(projectId, pmAccountId, { manager, lock: 'pessimistic_write' });
      } else {
        await this.authorize(manager, projectId, pmAccountId, 'pessimistic_write');
      }
      const repository = manager.getRepository(PMDecision);
      const existing = await repository.createQueryBuilder('decision')
        .addSelect('decision.referenceDigest')
        .where('decision.projectId = :projectId AND decision.simulationId = :simulationId', {
          projectId, simulationId: input.simulationId,
        }).getOne();
      if (existing) {
        if (existing.pmAccountId !== pmAccountId) throw forbidden();
        if (!matchesDecisionReference(input.simulationToken, existing.referenceDigest)) throw invalidEvidence();
        if (existing.decision !== input.decision) {
          throw new ConflictException({
            statusCode: 409, code: 'DECISION_CONFLICT', message: 'Lượt này đã có quyết định. Hãy xem lịch sử.',
          });
        }
        return { created: false, decision: response(existing) };
      }
      if (reconcile) throw unavailable();

      if (!key) throw unavailable();
      const claims = verified;
      if (!claims || claims.simulationId !== input.simulationId) throw invalidEvidence();
      if (claims.pmAccountId !== pmAccountId || claims.projectId !== projectId) throw forbidden();
      if (origin && (!closedLoopDemo(this.database.options) || !await lockFreshAiTask(manager, origin, dev))) {
        throw staleSimulation();
      }
      await this.requireFresh(manager, claims.snapshot,
        claims.snapshotExact?.availableHoursExact ?? decimalText(decimalFromNumber(claims.snapshot.availableHours)), origin);

      const row = {
        id: randomUUID(), simulationId: claims.simulationId, projectId, pmAccountId,
        decision: input.decision, decidedAt: new Date(), snapshot: claims.snapshot,
        expectedImpact: claims.expectedImpact, referenceDigest: decisionReferenceDigest(input.simulationToken),
      };
      await repository.insert(row);
      if (origin && claims.snapshotExact) {
        await manager.query(`INSERT INTO decision_availability_evidence
          (decisionId, semantics, availableHoursExact, supportHoursExact, taskContext) VALUES (?, ?, ?, ?, ?)`,
        [row.id, aiRemainingSemantics, claims.snapshotExact.availableHoursExact, claims.snapshotExact.supportHoursExact, JSON.stringify(origin)]);
      } else if (claims.snapshotExact) {
        await manager.getRepository(DecisionAvailabilityEvidence).insert({
          decisionId: row.id, semantics: remainingSemantics, ...claims.snapshotExact,
        });
      }
      if (origin && !originFresh(origin)) throw staleSimulation();
      return { created: true, decision: response(row) };
    });
  }

  private async authorize(
    manager: EntityManager, projectId: string, pmAccountId: string,
    lock: 'pessimistic_read' | 'pessimistic_write',
  ) {
    const [account] = await manager.query(
      'SELECT role, disabledAt FROM user_accounts WHERE id = ? LOCK IN SHARE MODE', [pmAccountId],
    ) as Pick<UserAccount, 'role' | 'disabledAt'>[];
    if (!account || account.disabledAt) throw unauthenticated();
    if (account.role !== 'PM') throw forbidden();
    await this.projects.requireOwned(projectId, pmAccountId, { manager, lock });
  }

  private async requireFresh(manager: EntityManager, snapshot: DecisionSnapshot, expectedHours: string, origin?: AiTaskOrigin) {
    const lock = { mode: 'pessimistic_write' } as const;
    const employee = await manager.getRepository(Employee).findOne({ where: { id: snapshot.employeeId }, lock });
    const skillLink = employee && await manager.getRepository(EmployeeSkill).findOne({
      where: { employeeId: snapshot.employeeId, skillId: snapshot.skillId }, lock,
    });
    if (origin) {
      if (!skillLink || await hasAiAllocationConflict(manager, origin) ||
          !matchesAiCapacity(origin, await this.availability.entryForEmployee(snapshot.employeeId, snapshot.weekStart, manager))) {
        throw staleSimulation();
      }
      return;
    }
    const capacity = skillLink && await this.availability.forEmployee(snapshot.employeeId, snapshot.weekStart, manager);
    if (!capacity || capacity.status !== 'AVAILABLE' || capacity.remainingHoursExact !== expectedHours) {
      throw staleSimulation();
    }
  }
}
