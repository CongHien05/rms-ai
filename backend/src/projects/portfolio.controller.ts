import { Controller, Get, InternalServerErrorException, Query } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { CurrentAccount, Roles, type Principal } from '../auth/auth-policy.js';
import { assessmentFreshnessColumns, assessmentSummaryColumns, riskSummary, utcFormat, type FreshnessRecord } from './risk-assessment-record.js';
import { groupedTaskInput, riskFreshness, type TaskInputGroup } from './risk-freshness.js';
import { riskCursor, riskPage } from './risk-pagination.js';

const taskStatuses = ['TODO', 'IN_PROGRESS', 'BLOCKED', 'DONE'] as const;
type ProjectTotals = { projectId: string; name: string; taskCount: number | string; sprintCount: number | string } &
  Record<(typeof taskStatuses)[number], number | string>;

function completion(doneCount: number, totalTaskCount: number) {
  return { doneCount, totalTaskCount, ratio: totalTaskCount === 0 ? null : doneCount / totalTaskCount };
}

@Controller('portfolio')
export class PortfolioController {
  constructor(private readonly database: DataSource) {}

  @Roles('PM')
  @Get('overview')
  overview(@CurrentAccount() actor: Principal, @Query() query: Record<string, unknown>) {
    const scope = `portfolio:${actor.accountId}`;
    const { limit, after } = riskPage(query, scope, false);
    return this.database.transaction('REPEATABLE READ', async manager => {
      const [clock] = await manager.query(`SELECT DATE_FORMAT(UTC_TIMESTAMP(6), '${utcFormat}') AS asOf`);
      const asOf = clock.asOf as string;
      const projects = await manager.query(`WITH owned AS (SELECT id, name FROM projects WHERE pmAccountId=?),
        sprint_totals AS (SELECT s.projectId, COUNT(*) AS sprintCount FROM sprints s JOIN owned p ON p.id=s.projectId
          GROUP BY s.projectId), task_totals AS (SELECT s.projectId, COUNT(*) AS taskCount,
          SUM(t.status='TODO') AS TODO, SUM(t.status='IN_PROGRESS') AS IN_PROGRESS,
          SUM(t.status='BLOCKED') AS BLOCKED, SUM(t.status='DONE') AS DONE
          FROM owned p JOIN sprints s ON s.projectId=p.id JOIN tasks t ON t.sprintId=s.id GROUP BY s.projectId)
        SELECT p.id AS projectId, p.name, COALESCE(s.sprintCount,0) AS sprintCount, COALESCE(t.taskCount,0) AS taskCount,
          COALESCE(t.TODO,0) AS TODO, COALESCE(t.IN_PROGRESS,0) AS IN_PROGRESS,
          COALESCE(t.BLOCKED,0) AS BLOCKED, COALESCE(t.DONE,0) AS DONE
        FROM owned p LEFT JOIN sprint_totals s ON s.projectId=p.id LEFT JOIN task_totals t ON t.projectId=p.id ORDER BY p.id`,
      [actor.accountId]) as ProjectTotals[];

      const latest = await manager.query(`SELECT ${assessmentSummaryColumns}, ${assessmentFreshnessColumns}
        FROM projects p JOIN risk_assessments a ON a.id=(SELECT candidate.id FROM risk_assessments candidate
          WHERE candidate.projectId=p.id ORDER BY candidate.capturedAt DESC, candidate.id DESC LIMIT 1)
        WHERE p.pmAccountId=?`, [actor.accountId]) as FreshnessRecord[];
      const latestByProject = new Map(latest.map(row => [row.projectId, row]));
      let inputs: Map<string, TaskInputGroup[]> | null = new Map();
      if (latest.length) {
        try {
          const groups = await manager.query(`${groupedTaskInput} JOIN projects p ON p.id=s.projectId
            WHERE p.pmAccountId=? AND EXISTS (SELECT 1 FROM risk_assessments a WHERE a.projectId=p.id)
            GROUP BY s.projectId, t.status, t.dueDate`, [actor.accountId]) as TaskInputGroup[];
          for (const group of groups) {
            const values = inputs.get(group.projectId);
            if (values) values.push(group);
            else inputs.set(group.projectId, [group]);
          }
        } catch {
          inputs = null;
        }
      }

      const totals = { projectCount: projects.length, sprintCount: 0, taskCount: 0,
        tasksByStatus: { TODO: 0, IN_PROGRESS: 0, BLOCKED: 0, DONE: 0 },
        neverAssessedProjectCount: 0, needsReassessmentProjectCount: 0, unknownFreshnessProjectCount: 0,
        unscoredProjectCount: 0 };
      const items = [];
      for (const project of projects) {
        const taskCount = Number(project.taskCount);
        const sprintCount = Number(project.sprintCount);
        const tasksByStatus = { TODO: Number(project.TODO), IN_PROGRESS: Number(project.IN_PROGRESS),
          BLOCKED: Number(project.BLOCKED), DONE: Number(project.DONE) };
        if (Object.values(tasksByStatus).reduce((sum, count) => sum + count, 0) !== taskCount) {
          throw new InternalServerErrorException('Dữ liệu trạng thái công việc không nhất quán.');
        }
        const row = latestByProject.get(project.projectId);
        const freshness = riskFreshness(row, inputs ? inputs.get(project.projectId) ?? [] : null, asOf);
        totals.sprintCount += sprintCount;
        totals.taskCount += taskCount;
        for (const status of taskStatuses) totals.tasksByStatus[status] += tasksByStatus[status];
        if (freshness.status === 'never_assessed') totals.neverAssessedProjectCount++;
        if (freshness.status === 'needs_reassessment') totals.needsReassessmentProjectCount++;
        if (freshness.status === 'unknown') totals.unknownFreshnessProjectCount++;
        if (row && row.status !== 'scored') totals.unscoredProjectCount++;
        if ((!after || project.projectId > after.id) && items.length <= limit) {
          items.push({ projectId: project.projectId, name: project.name, taskCount, sprintCount, tasksByStatus,
            completion: completion(tasksByStatus.DONE, taskCount), latestAssessment: row ? riskSummary(row) : null, freshness });
        }
      }
      const page = items.slice(0, limit);
      return { asOf, totals: { ...totals, completion: completion(totals.tasksByStatus.DONE, totals.taskCount) }, items: page,
        nextCursor: items.length > limit ? riskCursor(scope, page.at(-1)!.projectId) : null };
    });
  }
}
