import { HttpException, Injectable, type OnModuleInit } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource, type EntityManager } from 'typeorm';
import { forbidden } from '../auth/auth-policy.js';
import { syntheticTaskClosedLoopMigration } from '../database/migrations/1791300000000-add-synthetic-task-closed-loop.js';
import { verifySyntheticGate3Target } from '../database/synthetic-gate3-target.js';
import { getAvailabilityWeek } from '../employees/availability-week.js';
import {
  compareHours, decimalFromNumber, decimalText, parseDecimalHours, projectHoursNumber, type DecimalHours,
} from '../employees/decimal-hours.js';
import { RemainingAvailabilityService } from '../employees/remaining-availability.service.js';
import { assessmentDateInVietnam } from './risk-snapshot.js';
import {
  capacityDigest, closedLoopDemo, contextDigest, datasetVersion, expiresAt, originFresh, recommendationDemo,
  signSelection, verifySelection, type AiTaskOrigin,
} from './ai-task-origin.js';
import { decisionKey, issueDecisionEvidence } from './decision-context.js';
import { issueRecommendationProof, recommendationKey } from './recommendation-context.js';
import { ProjectSimulationService } from './project-simulation.service.js';
import {
  candidateLimit, demoLabel, featureSchemaVersion, modelDigest, modelVersion,
  RecommendationInferenceClient, type RecommendationFeatures,
} from './recommendation-inference.client.js';

type RankingRequest = { taskId: string; expectedRevision: number; skillId: string; requestId: string };
type TaskRow = {
  workflowRevision: number;
  status: string;
  assigneeEmployeeId: string | null;
  deadline: string | null;
  estimatedHours: number | null;
};
type EmployeeRow = {
  id: string; displayName: string; skillMatch: number | boolean; devAccountId: string | null;
  sameProjectAllocation: number | boolean;
};
type Candidate = {
  employeeId: string; displayName: string; devAccountId: string;
  remainingHoursExact: string; declaredHoursExact: string; allocatedHoursExact: string;
  availabilityRevision: number | null; workloadRatio: number; activeTaskCount: number | null;
  features: RecommendationFeatures | null;
};

const exclusions = [
  'SKILL_MISMATCH', 'DEV_INACTIVE', 'ALLOCATION_AMBIGUITY', 'MISSING_DECLARATION',
  'EXHAUSTED', 'OVER_ALLOCATED', 'INSUFFICIENT_HOURS', 'INVALID_DECLARATION',
] as const;
type Exclusion = typeof exclusions[number];
type Snapshot = {
  observedDate: string; weekStart: string; taskRevision: number; deadline: string;
  estimatedHours: number; estimatedHoursExact: string; eligibleCount: number;
  exclusions: Record<Exclusion, number>; candidates: Candidate[];
};

const maximum = decimalFromNumber(168);
const dayMs = 86_400_000;
const explanations = {
  fallback: { kind: 'BUSINESS_RULE' as const, basis: 'ELIGIBILITY_AND_REMAINING_HOURS' as const },
};

function failure(statusCode: number, code: string, message: string) {
  return new HttpException({ statusCode, code, message }, statusCode);
}

function invalidTask(fields: string[]) {
  return new HttpException({
    statusCode: 422, code: 'INVALID_TASK_CONTEXT', fields,
    message: 'Task chưa đủ ngữ cảnh để chạy đề xuất AI.',
  }, 422);
}

function stale() {
  return failure(409, 'STALE_TASK_CONTEXT', 'Ngữ cảnh đề xuất đã thay đổi. Hãy tải lại Task.');
}

function unavailable() {
  return failure(503, 'RECOMMENDATION_UNAVAILABLE', 'Chưa thể xác thực ngữ cảnh đề xuất AI.');
}

function candidateDigest(snapshot: Snapshot, candidate: Candidate) {
  return contextDigest([snapshot.taskRevision, snapshot.deadline, snapshot.observedDate, snapshot.estimatedHoursExact,
    candidate.employeeId, candidate.devAccountId, candidate.features]);
}

function localDayNumber(date: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const value = new Date(date + 'T00:00:00Z');
  return Number.isFinite(value.getTime()) && value.toISOString().startsWith(date) ? value.getTime() / dayMs : null;
}

// Follow Decimal ROUND_HALF_EVEN at six places; ML projection is separate from exact capacity checks.
export function workloadRatio(allocated: DecimalHours, declared: DecimalHours) {
  const exponent = Math.min(allocated.exponent, declared.exponent);
  const numerator = allocated.coefficient * 10n ** BigInt(allocated.exponent - exponent) * 1_000_000n;
  const denominator = declared.coefficient * 10n ** BigInt(declared.exponent - exponent);
  const quotient = numerator / denominator;
  const doubledRemainder = 2n * (numerator % denominator);
  return Number(quotient + (doubledRemainder > denominator ||
    (doubledRemainder === denominator && quotient % 2n === 1n) ? 1n : 0n)) / 1_000_000;
}

function ineligibleEmployee(row: EmployeeRow): Exclusion | null {
  if (!row.skillMatch) return 'SKILL_MISMATCH';
  if (!row.devAccountId) return 'DEV_INACTIVE';
  if (row.sameProjectAllocation) return 'ALLOCATION_AMBIGUITY';
  return null;
}

function exactOrder(left: Candidate, right: Candidate) {
  return compareHours(parseDecimalHours(right.remainingHoursExact)!, parseDecimalHours(left.remainingHoursExact)!) ||
    left.displayName.localeCompare(right.displayName, 'vi') ||
    left.employeeId.localeCompare(right.employeeId);
}

const forDisplay = (candidate: Candidate) => ({
  employeeId: candidate.employeeId, displayName: candidate.displayName,
  remainingHoursExact: candidate.remainingHoursExact, workloadRatio: candidate.workloadRatio,
  activeTaskCount: candidate.activeTaskCount, historyState: 'UNKNOWN' as const,
  selectionReceipt: null, expiresAt: null,
});

@Injectable()
export class AiTaskRecommendationService implements OnModuleInit {
  private readonly inFlight = new Set<string>();

  constructor(
    @InjectDataSource() private readonly database: DataSource,
    private readonly availability: RemainingAvailabilityService,
    private readonly inference: RecommendationInferenceClient,
    private readonly simulations: ProjectSimulationService,
  ) {}

  async onModuleInit() {
    if (!closedLoopDemo(this.database.options)) return;
    await verifySyntheticGate3Target(this.database.manager, this.database.options);
    const [migration] = await this.database.manager.query(
      'SELECT name FROM migrations WHERE name = ?', [syntheticTaskClosedLoopMigration],
    ) as { name: string }[];
    if (!migration) throw new Error('Gate 3 synthetic closed-loop migration is required before enabling writes.');
  }

  async rank(projectId: string, actorId: string, input: RankingRequest) {
    await this.assertOwner(this.database.manager, projectId, actorId);
    if (!recommendationDemo(this.database.options)) {
      throw failure(503, 'RECOMMENDATION_UNAVAILABLE', 'Đề xuất AI chỉ khả dụng trên môi trường demo đã cấu hình.');
    }
    if (this.inFlight.has(actorId)) {
      throw failure(429, 'RECOMMENDATION_BUSY', 'Đang xếp hạng nhân sự. Hãy thử lại sau.');
    }
    this.inFlight.add(actorId);
    try {
      return await this.evaluate(projectId, actorId, input);
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw failure(503, 'RECOMMENDATION_UNAVAILABLE', 'Chưa xác minh được dữ liệu nguồn lực.');
    } finally {
      this.inFlight.delete(actorId);
    }
  }

  async whatIf(projectId: string, actorId: string, runId: string, receipt: string) {
    await this.assertOwner(this.database.manager, projectId, actorId);
    const proofKey = recommendationKey();
    const key = decisionKey();
    if (!closedLoopDemo(this.database.options) || !proofKey || !key) throw unavailable();
    const origin = verifySelection(proofKey, receipt);
    if (!origin || origin.projectId !== projectId || origin.pmAccountId !== actorId) {
      throw failure(400, 'INVALID_SELECTION_RECEIPT', 'Bằng chứng chọn ứng viên không hợp lệ.');
    }
    const current = await this.recheck(origin);
    const scenario = {
      projectId, employeeId: origin.employeeId, skillId: origin.skillId,
      weekStart: origin.weekStart, requiredHours: current.estimatedHours,
    };
    let result;
    try {
      result = await this.simulations.simulate(projectId, { runId, scenario: {
        ...scenario, supportHours: current.estimatedHours, supportHoursExact: origin.supportHoursExact,
        recommendationContext: issueRecommendationProof(proofKey, scenario),
      } });
    } catch (error) {
      if (error instanceof HttpException && error.getStatus() < 500) throw stale();
      throw unavailable();
    }
    await this.recheck(origin);
    if (result.outcome !== 'available' || !result.snapshotExact ||
        result.snapshotExact.availableHoursExact !== origin.remainingHoursExact ||
        result.snapshotExact.supportHoursExact !== origin.supportHoursExact) throw stale();
    try {
      return { ...result, decisionEvidence: issueDecisionEvidence(key, actorId, { ...result, taskContext: origin }) };
    } catch {
      throw unavailable();
    }
  }

  private async recheck(origin: AiTaskOrigin) {
    this.verifyClock(origin);
    if (!originFresh(origin)) throw stale();
    let snapshot: Snapshot;
    try {
      snapshot = await this.snapshot(origin.projectId, origin.pmAccountId, {
        taskId: origin.taskId, expectedRevision: origin.taskRevision, skillId: origin.skillId, requestId: '',
      }, new Date());
    } catch (error) {
      if (error instanceof HttpException) {
        if ([404, 422].includes(error.getStatus())) throw stale();
        throw error;
      }
      throw unavailable();
    }
    this.verifyClock(origin);
    const candidate = snapshot.candidates.find(item => item.employeeId === origin.employeeId);
    if (!candidate || !originFresh(origin) || candidateDigest(snapshot, candidate) !== origin.snapshotDigest ||
        capacityDigest(candidate) !== origin.capacityDigest) throw stale();
    return snapshot;
  }

  private async evaluate(projectId: string, actorId: string, input: RankingRequest) {
    const capturedAt = new Date();
    const snapshot = await this.snapshot(projectId, actorId, input, capturedAt);
    const base = {
      requestId: input.requestId, projectId, taskId: input.taskId, skillId: input.skillId,
      taskRevision: snapshot.taskRevision, capturedAt: capturedAt.toISOString(), observedDate: snapshot.observedDate,
      weekStart: snapshot.weekStart, deadline: snapshot.deadline, estimatedHours: snapshot.estimatedHours,
      estimatedHoursExact: snapshot.estimatedHoursExact, eligibleCount: snapshot.eligibleCount,
      exclusions: snapshot.exclusions, handoff: 'REVIEW_PENDING' as const,
    };
    const initial = { ...base, model: null, candidates: [], reason: null, unscoredCount: 0 };
    this.verifyClock(snapshot);
    if (!snapshot.eligibleCount) return { ...initial, outcome: 'NO_ELIGIBLE_CANDIDATE' };
    if (snapshot.eligibleCount > candidateLimit) {
      return { ...initial, outcome: 'CANDIDATE_LIMIT', reason: 'OVER_CANDIDATE_LIMIT' };
    }

    const rows = snapshot.candidates.flatMap(item => item.features ? [item.features] : []);
    const inference = rows.length === snapshot.eligibleCount
      ? await this.inference.predict(input.requestId, rows)
      : { status: 'FEATURE_UNAVAILABLE' as const };
    this.verifyClock(snapshot);
    let latest: Snapshot;
    try {
      latest = await this.snapshot(projectId, actorId, input, new Date());
    } catch (error) {
      if (error instanceof HttpException && error.getStatus() === 422) throw stale();
      throw error;
    }
    this.verifyClock(snapshot);
    if (JSON.stringify(latest) !== JSON.stringify(snapshot)) throw stale();

    if (inference.status === 'ok') {
      const scores = inference.predictions.filter(row => row.status === 'SCORED')
        .map(row => ({ row, candidate: snapshot.candidates[row.candidateKey] }));
      if (scores.length) {
        const proofKey = closedLoopDemo(this.database.options) && decisionKey() ? recommendationKey() : null;
        const issuedAt = capturedAt.getTime();
        const expiry = expiresAt(issuedAt, snapshot.observedDate);
        return {
          ...base, handoff: proofKey ? 'AVAILABLE' : base.handoff, outcome: 'ML_RANKED',
          model: { modelVersion, featureSchemaVersion, provenanceId: modelDigest,
            trainingSource: 'SYNTHETIC', displayLabel: demoLabel, datasetVersion },
          reason: scores.length < snapshot.eligibleCount ? 'PARTIALLY_UNSCORED' : null,
          unscoredCount: snapshot.eligibleCount - scores.length,
          candidates: scores.sort((a, b) => b.row.probability - a.row.probability || exactOrder(a.candidate, b.candidate))
            .map(({ row, candidate }) => {
              const origin: AiTaskOrigin = {
                version: 'ai-task-origin-v1', source: 'ML', pmAccountId: actorId, projectId, taskId: input.taskId,
                taskRevision: snapshot.taskRevision, employeeId: candidate.employeeId, devAccountId: candidate.devAccountId,
                skillId: input.skillId, weekStart: snapshot.weekStart, observedDate: snapshot.observedDate,
                deadline: snapshot.deadline, requiredHoursExact: snapshot.estimatedHoursExact,
                supportHoursExact: snapshot.estimatedHoursExact, remainingHoursExact: candidate.remainingHoursExact,
                snapshotDigest: candidateDigest(snapshot, candidate), capacityDigest: capacityDigest(candidate),
                issuedAt, expiresAt: expiry, modelVersion, featureSchemaVersion, provenanceId: modelDigest,
                datasetVersion, probability: row.probability, features: candidate.features!,
              };
              const selectionReceipt = proofKey && Date.now() < expiry ? signSelection(proofKey, origin) : null;
              return {
                ...forDisplay(candidate), source: 'ML', score: row.probability, explanation: row.explanation,
                selectionReceipt, expiresAt: selectionReceipt ? new Date(expiry).toISOString() : null,
              };
            }),
        };
      }
    }

    return {
      ...initial, outcome: 'RULE_BASED_FALLBACK',
      reason: inference.status === 'ok' ? 'NO_SCORED_CANDIDATE' : inference.status,
      candidates: [...snapshot.candidates].sort(exactOrder).map(candidate => ({
        ...forDisplay(candidate), source: 'RULE_BASED', score: null, explanation: explanations.fallback,
      })),
    };
  }

  private verifyClock(snapshot: Pick<Snapshot, 'observedDate' | 'weekStart'>) {
    const now = new Date();
    if (getAvailabilityWeek(now).weekStart !== snapshot.weekStart) {
      throw failure(409, 'WEEK_ROLLOVER', 'Tuần Việt Nam đã đổi. Hãy tải lại Task.');
    }
    if (assessmentDateInVietnam(now) !== snapshot.observedDate) throw stale();
  }

  private async assertOwner(manager: EntityManager, projectId: string, actorId: string) {
    const [project] = await manager.query('SELECT pmAccountId FROM projects WHERE id = ?', [projectId]) as
      { pmAccountId: string | null }[];
    if (!project) throw failure(404, 'PROJECT_NOT_FOUND', 'Không tìm thấy Project.');
    if (project.pmAccountId !== actorId) throw forbidden();
  }

  private snapshot(projectId: string, actorId: string, input: RankingRequest, now: Date): Promise<Snapshot> {
    const observedDate = assessmentDateInVietnam(now);
    const { weekStart, weekEnd } = getAvailabilityWeek(now);
    return this.database.transaction('REPEATABLE READ', async manager => {
      await this.assertOwner(manager, projectId, actorId);
      const [task] = await manager.query(
        `SELECT t.workflowRevision, t.status, t.assigneeEmployeeId, t.estimatedHours,
                DATE_FORMAT(t.dueDate, '%Y-%m-%d') AS deadline
         FROM tasks t JOIN sprints s ON s.id = t.sprintId WHERE t.id = ? AND s.projectId = ?`,
        [input.taskId, projectId],
      ) as TaskRow[];
      if (!task) throw failure(404, 'TASK_NOT_FOUND', 'Không tìm thấy Task trong Project.');
      if (task.workflowRevision !== input.expectedRevision) throw stale();
      const [skill] = await manager.query('SELECT id FROM skills WHERE id = ?', [input.skillId]) as { id: string }[];
      if (!skill) throw failure(404, 'SKILL_NOT_FOUND', 'Kỹ năng đã chọn không còn khả dụng.');
      const estimate = task.estimatedHours;
      const deadline = task.deadline;
      const days = deadline ? localDayNumber(deadline) : null;
      const invalid: string[] = [];
      if (task.status !== 'TODO') invalid.push('status');
      if (task.assigneeEmployeeId !== null) invalid.push('assignee');
      if (estimate === null || !Number.isFinite(estimate) || estimate <= 0) invalid.push('estimatedHours');
      if (!deadline || days === null || deadline < observedDate || deadline > weekEnd) invalid.push('deadline');
      if (invalid.length) throw invalidTask(invalid);

      const required = decimalFromNumber(estimate!);
      const daysUntilDeadline = days! - localDayNumber(observedDate)!;
      const { eligibleCount, candidates, counts } = await this.candidates(
        manager, projectId, input, weekStart, required, daysUntilDeadline,
      );
      return {
        observedDate, weekStart, taskRevision: task.workflowRevision, deadline: deadline!,
        estimatedHours: estimate!, estimatedHoursExact: decimalText(required), eligibleCount, candidates,
        exclusions: counts,
      };
    });
  }

  private async candidates(manager: EntityManager, projectId: string, input: RankingRequest, week: string,
    required: DecimalHours, daysUntilDeadline: number) {
    const rows = await manager.query(
      `SELECT e.id, e.displayName, (es.employeeId IS NOT NULL) AS skillMatch, u.id AS devAccountId,
              EXISTS(SELECT 1 FROM project_allocations a
                     WHERE a.employeeId = e.id AND a.projectId = ? AND a.weekStart = ?) AS sameProjectAllocation
       FROM employees e
       LEFT JOIN employee_skills es ON es.employeeId = e.id AND es.skillId = ?
       LEFT JOIN user_accounts u ON u.employeeId = e.id AND u.role = 'DEV' AND u.disabledAt IS NULL
       ORDER BY e.id`,
      [projectId, week, input.skillId],
    ) as EmployeeRow[];
    const counts = Object.fromEntries(exclusions.map(key => [key, 0])) as Record<Exclusion, number>;
    const included = rows.filter(row => {
      const excluded = ineligibleEmployee(row);
      if (excluded) counts[excluded]++;
      return !excluded;
    });
    const capacity = await this.availability.forWeekEntries(week, manager, included.map(row => row.id));
    const candidates: Candidate[] = [];
    for (const row of included) {
      const entry = capacity.get(row.id);
      if (!entry || entry.capacity.status === 'MISSING') {
        counts.MISSING_DECLARATION++;
        continue;
      }
      if (entry.capacity.status !== 'AVAILABLE') {
        counts[entry.capacity.status]++;
        continue;
      }
      const remaining = parseDecimalHours(entry.capacity.remainingHoursExact);
      if (!remaining || !entry.declared || compareHours(entry.declared, maximum) > 0) {
        counts.INVALID_DECLARATION++;
        continue;
      }
      if (compareHours(remaining, required) < 0) {
        counts.INSUFFICIENT_HOURS++;
        continue;
      }
      candidates.push({
        employeeId: row.id, displayName: row.displayName, devAccountId: row.devAccountId!,
        declaredHoursExact: decimalText(entry.declared), allocatedHoursExact: decimalText(entry.allocated),
        remainingHoursExact: decimalText(remaining), availabilityRevision: entry.revision,
        workloadRatio: workloadRatio(entry.allocated, entry.declared), activeTaskCount: null, features: null,
      });
    }
    if (candidates.length > 0 && candidates.length <= candidateLimit) {
      await this.readWorkload(manager, input.taskId, required, daysUntilDeadline, candidates);
    }
    return { eligibleCount: candidates.length, candidates, counts };
  }

  private async readWorkload(manager: EntityManager, taskId: string, required: DecimalHours, daysUntilDeadline: number,
    candidates: Candidate[]) {
    const records = await manager.query(
      `SELECT assigneeEmployeeId, COUNT(*) AS activeTaskCount FROM tasks
       WHERE assigneeEmployeeId IN (?) AND id <> ? AND status IN ('TODO', 'IN_PROGRESS', 'BLOCKED')
       GROUP BY assigneeEmployeeId`, [candidates.map(row => row.employeeId), taskId],
    ) as { assigneeEmployeeId: string; activeTaskCount: string | number }[];
    const counts = new Map(records.map(row => [row.assigneeEmployeeId, Number(row.activeTaskCount)]));
    for (const candidate of candidates) {
      const activeTaskCount = counts.get(candidate.employeeId) ?? 0;
      if (!Number.isInteger(activeTaskCount) || activeTaskCount < 0 || activeTaskCount > 2 ** 31 - 1) continue;
      candidate.activeTaskCount = activeTaskCount;
      candidate.features = {
        estimatedHours: projectHoursNumber(required), daysUntilDeadline,
        remainingHours: projectHoursNumber(parseDecimalHours(candidate.remainingHoursExact)!),
        workloadRatio: candidate.workloadRatio, activeTaskCount,
      };
    }
  }
}
