import { Column, Entity, Index, PrimaryColumn } from 'typeorm';
import type { RiskExplanation, RiskPrediction } from './risk-client.js';
import type { FeatureValues } from './risk-snapshot.js';

@Entity({ name: 'risk_assessments' })
@Index('UQ_risk_assessment_request', ['projectId', 'actorAccountId', 'requestKey'], { unique: true })
@Index('IDX_risk_assessment_latest', ['projectId', 'capturedAt', 'id'])
export class RiskAssessment {
  @PrimaryColumn({ type: 'varchar', length: 36 }) id: string;
  @Column({ type: 'varchar', length: 36 }) projectId: string;
  @Column({ type: 'varchar', length: 36 }) actorAccountId: string;
  @Column({ type: 'varchar', length: 36 }) requestKey: string;
  @Column({ type: 'datetime', precision: 6 }) capturedAt: string;
  @Column({ type: 'datetime', precision: 6 }) completedAt: string;
  @Column({ type: 'date' }) assessmentDate: string;
  @Column({ type: 'varchar', length: 32 }) status: RiskPrediction['status'];
  @Column({ type: 'double', nullable: true }) probability: number | null;
  @Column({ type: 'varchar', length: 128, nullable: true }) modelVersion: string | null;
  @Column({ type: 'int', unsigned: true }) eligibleTaskCount: number;
  @Column({ type: 'int', unsigned: true }) openTasksMissingDeadline: number;
  @Column({ type: 'int', unsigned: true }) taskCount: number;
  @Column({ type: 'mediumblob' }) snapshotBytes: Buffer;
  @Column({ type: 'binary', length: 32 }) snapshotFingerprint: Buffer;
  @Column({ type: 'varchar', length: 64 }) snapshotSchemaVersion: string;
  @Column({ type: 'varchar', length: 64 }) inputPolicyVersion: string;
  @Column({ type: 'varchar', length: 192, nullable: true }) scoringIdentity: string | null;
  @Column({ type: 'varchar', length: 64, nullable: true }) featureSchemaVersion: string | null;
  @Column({ type: 'varchar', length: 64, nullable: true }) xaiSchemaVersion: string | null;
  @Column({ type: 'json', nullable: true }) featureValues: FeatureValues | null;
  @Column({ type: 'varchar', length: 32, nullable: true }) featureProvenance: 'verified_upstream' | 'derived_from_input_v1' | null;
  @Column({ type: 'json', nullable: true }) explanation: RiskExplanation | null;
}
