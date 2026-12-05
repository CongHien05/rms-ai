import { randomUUID } from 'node:crypto';
import { ConflictException, HttpException, Injectable, ServiceUnavailableException, UnprocessableEntityException } from '@nestjs/common';
import { DataSource, type EntityManager } from 'typeorm';
import { forbidden, unauthenticated, type Principal } from '../auth/auth-policy.js';
import { ProjectsService } from './projects.service.js';
import { RiskClient } from './risk-client.js';
import { assessmentDetailColumns, riskReceipt, sqlTime, utcFormat, type DetailRecord } from './risk-assessment-record.js';
import { assessmentDateInVietnam, canonicalSnapshot, inputPolicy, maxRiskTasks, maxSnapshotBytes,
  snapshotFeatures, snapshotSchema, type SnapshotTask } from './risk-snapshot.js';

export { assessmentDateInVietnam } from './risk-snapshot.js';

type Capture = { projectId: string; capturedAt: string; taskId: string | null } & SnapshotTask;

function inputLimit() {
  return new UnprocessableEntityException({ statusCode: 422, code: 'RISK_INPUT_LIMIT',
    message: 'Dữ liệu công việc vượt giới hạn của một lượt đánh giá.' });
}

function persistenceError(unknown = false) {
  return new ServiceUnavailableException({ statusCode: 503,
    code: unknown ? 'RISK_OUTCOME_UNKNOWN' : 'RISK_PERSISTENCE_FAILED',
    message: unknown ? 'Chưa xác nhận được lượt đánh giá đã lưu. Hãy thử lại cùng yêu cầu.' :
      'Chưa lưu được kết quả đánh giá.' });
}

function duplicateRiskKey(error: unknown) {
  if (typeof error !== 'object' || error === null) return false;
  const dbError = error as { code?: string; message?: string };
  return dbError.code === 'ER_DUP_ENTRY' && !!dbError.message?.includes('UQ_risk_assessment_request');
}

@Injectable()
export class ProjectRiskService {
  constructor(private readonly database: DataSource, private readonly projects: ProjectsService,
    private readonly riskClient: RiskClient) {}

  async assess(projectId: string, actor: Principal, suppliedKey?: string) {
    const owned = await this.projects.requireOwned(projectId, actor.accountId);
    const requestKey = suppliedKey ?? randomUUID();
    let capture: Capture[];
    try {
      if (suppliedKey) {
        const saved = await this.replay(this.database.manager, owned.id, actor.accountId, requestKey);
        if (saved) return riskReceipt(saved);
      }
      capture = await this.database.manager.query(`SELECT p.id AS projectId, t.id AS taskId, t.status,
        DATE_FORMAT(t.dueDate, '%Y-%m-%d') AS dueDate, DATE_FORMAT(UTC_TIMESTAMP(6), '${utcFormat}') AS capturedAt
        FROM projects p LEFT JOIN (sprints s JOIN tasks t ON t.sprintId=s.id) ON s.projectId=p.id
        WHERE p.id=? AND p.pmAccountId=?
        LIMIT ?`, [owned.id, actor.accountId, maxRiskTasks + 1]);
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw persistenceError();
    }
    if (!capture.length) throw forbidden();
    const { capturedAt } = capture[0];
    const tasks = capture.filter(row => row.taskId !== null);
    if (tasks.length > maxRiskTasks) throw inputLimit();
    const assessmentDate = assessmentDateInVietnam(new Date(capturedAt));
    const snapshot = canonicalSnapshot(owned.id, assessmentDate, tasks);
    if (snapshot.bytes.length > maxSnapshotBytes) throw inputLimit();

    const prediction = await this.riskClient.predict(snapshot.request, snapshot.body);
    const details = snapshotFeatures(snapshot.request, prediction);
    const runner = this.database.createQueryRunner();
    let committing = false;
    let failure: unknown;
    try {
      await runner.connect();
      await runner.startTransaction('READ COMMITTED');
      const manager = runner.manager;
      const session = await this.lockOwner(manager, owned.id, actor);
      const id = randomUUID();
      const [{ completedAt }] = await manager.query(`SELECT DATE_FORMAT(UTC_TIMESTAMP(6), '${utcFormat}') AS completedAt`);
      const row: DetailRecord = { ...prediction, ...details, id, capturedAt, completedAt, assessmentDate,
        actorAccountId: actor.accountId, taskCount: tasks.length, snapshotFingerprint: snapshot.fingerprint,
        snapshotSchemaVersion: snapshotSchema, inputPolicyVersion: inputPolicy };
      await manager.query(`INSERT INTO risk_assessments
        (id,projectId,actorAccountId,requestKey,capturedAt,completedAt,assessmentDate,status,probability,modelVersion,
         eligibleTaskCount,openTasksMissingDeadline,taskCount,snapshotBytes,snapshotFingerprint,snapshotSchemaVersion,
         inputPolicyVersion,scoringIdentity,featureSchemaVersion,xaiSchemaVersion,featureValues,featureProvenance,explanation)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`, [id, owned.id, actor.accountId, requestKey,
        sqlTime(capturedAt), sqlTime(completedAt), assessmentDate, row.status, row.probability, row.modelVersion,
        row.eligibleTaskCount, row.openTasksMissingDeadline, row.taskCount, snapshot.bytes, snapshot.fingerprint, snapshotSchema,
        inputPolicy, row.scoringIdentity, row.featureSchemaVersion, row.xaiSchemaVersion,
        row.featureValues && JSON.stringify(row.featureValues), row.featureProvenance,
        row.explanation && JSON.stringify(row.explanation)]);
      if (session.expiresAt <= new Date()) throw unauthenticated();
      committing = true;
      await runner.commitTransaction();
      return riskReceipt(row);
    } catch (error) {
      if (runner.isTransactionActive) await runner.rollbackTransaction().catch(() => undefined);
      if (error instanceof HttpException) throw error;
      failure = error;
    } finally {
      await runner.release().catch(() => undefined);
    }

    if (committing || duplicateRiskKey(failure)) {
      try {
        const winner = await this.database.transaction('READ COMMITTED', async manager => {
          await this.lockOwner(manager, owned.id, actor);
          return this.replay(manager, owned.id, actor.accountId, requestKey);
        });
        if (winner) return riskReceipt(winner);
      } catch (error) {
        if (error instanceof HttpException) throw error;
      }
      throw persistenceError(true);
    }
    throw persistenceError();
  }

  private async replay(manager: EntityManager, projectId: string, accountId: string, key: string) {
    const [saved] = await manager.query(`SELECT ${assessmentDetailColumns} FROM risk_assessments a
      JOIN projects p ON p.id=a.projectId AND p.pmAccountId=?
      WHERE a.projectId=? AND a.actorAccountId=? AND a.requestKey=?`, [accountId, projectId, accountId, key]) as DetailRecord[];
    if (saved && (saved.snapshotSchemaVersion !== snapshotSchema || saved.inputPolicyVersion !== inputPolicy)) {
      throw new ConflictException({ statusCode: 409, code: 'RISK_REQUEST_INCOMPATIBLE',
        message: 'Mã yêu cầu đã được lưu cho một hợp đồng đánh giá khác.' });
    }
    return saved;
  }

  private async lockOwner(manager: EntityManager, projectId: string, actor: Principal) {
    const [account] = await manager.query('SELECT id, role, disabledAt FROM user_accounts WHERE id=? LOCK IN SHARE MODE', [actor.accountId]);
    const [session] = await manager.query('SELECT accountId, expiresAt FROM auth_sessions WHERE tokenDigest=? LOCK IN SHARE MODE', [actor.tokenDigest]);
    if (!account || account.disabledAt || session?.accountId !== actor.accountId || session.expiresAt <= new Date()) {
      throw unauthenticated();
    }
    if (actor.role !== 'PM' || account.role !== 'PM') throw forbidden();
    await this.projects.requireOwned(projectId, actor.accountId, { manager, lock: 'pessimistic_read' });
    if (session.expiresAt <= new Date()) throw unauthenticated();
    return session as { expiresAt: Date };
  }
}
