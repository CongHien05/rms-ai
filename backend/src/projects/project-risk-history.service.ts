import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { DataSource, type EntityManager } from 'typeorm';
import { forbidden } from '../auth/auth-policy.js';
import { assessmentDetailColumns, assessmentFreshnessColumns, assessmentSummaryColumns,
  riskDetail, riskSummary, sqlTime, utcFormat, type DetailRecord, type FreshnessRecord } from './risk-assessment-record.js';
import { readProjectTaskInput, riskFreshness } from './risk-freshness.js';
import { riskCursor, riskPage } from './risk-pagination.js';
import { riskFeatureNames } from './risk-client.js';

@Injectable()
export class ProjectRiskHistory {
  constructor(private readonly database: DataSource) {}

  async list(projectId: string, accountId: string, query: Record<string, unknown>) {
    return this.owned(projectId, accountId, async (manager, id, asOf) => {
      const { limit, after } = riskPage(query, id, true);
      const afterTime = after && sqlTime(after.capturedAt);
      const rows = await manager.query(`SELECT ${assessmentSummaryColumns}${after ? '' : `, ${assessmentFreshnessColumns}`}
        FROM risk_assessments a WHERE a.projectId=?
        ${after ? 'AND (a.capturedAt<? OR (a.capturedAt=? AND a.id<?))' : ''}
        ORDER BY a.capturedAt DESC, a.id DESC LIMIT ?`,
      [id, ...(after ? [afterTime, afterTime, after.id] : []), limit + 1]) as FreshnessRecord[];
      const page = rows.slice(0, limit);
      const last = page.at(-1);
      const latest = after ? undefined : rows[0];
      return { items: page.map(riskSummary), asOf,
        nextCursor: rows.length > limit && last ? riskCursor(id, last.id, last.capturedAt) : null,
        ...(!after ? { latest: latest ? { ...riskSummary(latest),
          freshness: riskFreshness(latest, await readProjectTaskInput(manager, id), asOf) } : null } : {}) };
    });
  }

  async detail(projectId: string, accountId: string, assessmentId: string) {
    return this.owned(projectId, accountId, async (manager, id, asOf) => {
      const [row] = await this.find(manager, id, [assessmentId]);
      return { ...riskDetail(row), asOf, freshness: riskFreshness(row, await readProjectTaskInput(manager, id), asOf) };
    });
  }

  async compare(projectId: string, accountId: string, baseId: string, targetId: string) {
    if (baseId === targetId) throw new BadRequestException('Chọn hai lượt đánh giá khác nhau để so sánh.');
    return this.owned(projectId, accountId, async (manager, id, asOf) => {
      const rows = await this.find(manager, id, [baseId, targetId]);
      const input = await readProjectTaskInput(manager, id);
      const [base, target] = [baseId, targetId].map(key => {
        const row = rows.find(record => record.id === key)!;
        return { ...riskDetail(row), asOf, freshness: riskFreshness(row, input, asOf) };
      });
      return { base, target, ...compareRisk(base, target) };
    });
  }

  private async find(manager: EntityManager, projectId: string, ids: string[]) {
    const rows = await manager.query(`SELECT ${assessmentDetailColumns} FROM risk_assessments a
      WHERE a.projectId=? AND a.id IN (?)`, [projectId, ids]) as DetailRecord[];
    if (rows.length !== ids.length) throw new NotFoundException('Không tìm thấy lượt đánh giá.');
    return rows;
  }

  private owned<T>(projectId: string, accountId: string,
    read: (manager: EntityManager, id: string, asOf: string) => Promise<T>) {
    return this.database.transaction('REPEATABLE READ', async manager => {
      const [project] = await manager.query(`SELECT id, pmAccountId, DATE_FORMAT(UTC_TIMESTAMP(6), '${utcFormat}') AS asOf
        FROM projects WHERE id=?`, [projectId]) as { id: string; pmAccountId: string; asOf: string }[];
      if (!project) throw new NotFoundException('Không tìm thấy Project.');
      if (project.pmAccountId !== accountId) throw forbidden();
      return read(manager, project.id, project.asOf);
    });
  }
}

type RiskDetail = ReturnType<typeof riskDetail>;

export function compareRisk(base: RiskDetail, target: RiskDetail) {
  let scoreReason: string | null = null;
  if (base.probability === null || target.probability === null) scoreReason = 'UNSCORED';
  else if (!base.scoringIdentity || !target.scoringIdentity) scoreReason = 'IDENTITY_UNVERIFIED';
  else if (base.scoringIdentity !== target.scoringIdentity || base.modelVersion !== target.modelVersion ||
      base.snapshotSchemaVersion !== target.snapshotSchemaVersion || base.inputPolicyVersion !== target.inputPolicyVersion ||
      base.featureSchemaVersion !== target.featureSchemaVersion) scoreReason = 'MODEL_OR_SCHEMA_MISMATCH';

  const probabilityDelta = scoreReason ? null : target.probability! - base.probability!;
  const features = !scoreReason && base.featureSchemaVersion && base.featureValues && target.featureValues
    ? riskFeatureNames.map(featureName => ({ featureName,
      delta: Number.isFinite(base.featureValues?.[featureName]) && Number.isFinite(target.featureValues?.[featureName])
        ? target.featureValues![featureName] - base.featureValues![featureName] : null })) : null;
  const contributions = !scoreReason && base.xaiSchemaVersion && base.xaiSchemaVersion === target.xaiSchemaVersion &&
    base.explanation && target.explanation ? riskFeatureNames.map(featureName => {
      const before = base.explanation!.contributions.find(term => term.featureName === featureName);
      const after = target.explanation!.contributions.find(term => term.featureName === featureName);
      return { featureName, delta: before && after ? after.contribution - before.contribution : null };
    }) : null;
  return { compatibility: { scoreReason,
    featureReason: scoreReason ?? (features?.every(item => item.delta !== null) ? null : 'FEATURE_UNAVAILABLE'),
    contributionReason: scoreReason ?? (contributions?.every(item => item.delta !== null) ? null : 'XAI_UNAVAILABLE') },
    probabilityDelta, features, contributions };
}
