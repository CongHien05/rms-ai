import { apiFetch } from '../auth/session.ts'
import { useEffect, useRef, useState } from 'react'
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  EmptyState,
  ErrorState,
  Icon,
  Skeleton,
  StatusBadge,
  Tooltip,
} from '../components/ui'
import { formatCalendarDate } from '../layout/formatCalendarDate'
import { parseRiskAssessment, type RiskAssessment } from './riskAssessmentResponse.ts'
import { freshnessLabels, readRiskPage, reasonLabel, record, riskTime } from './riskHistory.ts'
import { useRiskRead } from './useRiskRead.ts'
import { ProjectRiskHistory } from './ProjectRiskHistory.tsx'
import { pendingRiskKey, storeRiskKey } from './riskRequestIntent.ts'

type State =
  | { status: 'idle' | 'loading' | 'error' | 'unknown' | 'incompatible' | 'input-limit' }
  | { status: 'ready'; assessment: RiskAssessment; taskDataVersion: number; receivedAt: Date; id: string | null }

const percent = new Intl.NumberFormat('vi-VN', { style: 'percent', maximumFractionDigits: 2 })
const signed = new Intl.NumberFormat('vi-VN', { signDisplay: 'exceptZero', maximumSignificantDigits: 3 })
const receivedTime = new Intl.DateTimeFormat('vi-VN', {
  timeZone: 'Asia/Ho_Chi_Minh',
  dateStyle: 'short',
  timeStyle: 'medium',
})

const factorHints: Record<string, string> = {
  'Số công việc mở đến hạn trong cửa sổ': 'Tổng số công việc khác DONE có hạn từ D+1 đến D+7 tính từ ngày đánh giá.',
  'Số công việc đang bị chặn': 'Số công việc đủ điều kiện hiện đang ở trạng thái Bị chặn (BLOCKED).',
  'Số công việc chưa làm': 'Số công việc đủ điều kiện hiện đang ở trạng thái Chưa làm (TODO).',
  'Số công việc đến hạn trong 2 ngày': 'Số công việc mở có hạn gần (D+1 hoặc D+2).',
  'Số ngày trung bình còn lại đến hạn': 'Trung bình số ngày còn lại từ ngày đánh giá tới hạn hoàn thành của các Task đủ điều kiện.',
}

const freshnessTone = {
  never_assessed: 'neutral' as const,
  needs_reassessment: 'warning' as const,
  current: 'success' as const,
  unknown: 'info' as const,
}

export function ProjectRiskAssessment({
  projectId,
  taskDataVersion,
  visible,
  onOpenResources,
}: {
  readonly projectId: string
  readonly taskDataVersion: number
  readonly visible: boolean
  onOpenResources: () => void
}) {
  const [state, setState] = useState<State>(() => ({ status: pendingRiskKey(projectId) ? 'unknown' : 'idle' }))
  const active = useRef<AbortController | null>(null)
  const pendingKey = useRef<string | null>(null)
  const [reload, setReload] = useState(0)
  const path = `/api/projects/${projectId}/risk-assessments`
  const revision = taskDataVersion + reload
  const { result, loading } = useRiskRead(visible ? path : null, revision)
  const history =
    result?.status === 'ready' && record(result.body)?.latest !== undefined
      ? readRiskPage(result.body, projectId)
      : null

  const latest = history?.latest
  const latestNeedsDetail =
    visible &&
    !!latest &&
    latest.assessment.status === 'scored' &&
    !(latest.assessment.contributions?.length)
  const latestDetailRead = useRiskRead(
    latestNeedsDetail && latest ? `${path}/${latest.id}` : null,
    revision,
  )
  const detailedLatest =
    latestDetailRead.result?.status === 'ready'
      ? parseRiskAssessment(latestDetailRead.result.body, projectId)
      : null

  useEffect(() => () => active.current?.abort(), [])

  async function assess(retry = false) {
    if (active.current) return
    const request = new AbortController()
    active.current = request
    setState({ status: 'loading' })
    pendingKey.current = (retry && (pendingKey.current ?? pendingRiskKey(projectId))) || crypto.randomUUID()
    storeRiskKey(projectId, pendingKey.current)

    try {
      const response = await apiFetch(path, {
        method: 'POST',
        headers: { 'Idempotency-Key': pendingKey.current },
        signal: AbortSignal.any([request.signal, AbortSignal.timeout(15_000)]),
      })
      const body: unknown = await response.json()
      if (!response.ok) {
        if (!request.signal.aborted) {
          const code = record(body)?.code
          setState({
            status:
              code === 'RISK_OUTCOME_UNKNOWN'
                ? 'unknown'
                : code === 'RISK_INPUT_LIMIT'
                  ? 'input-limit'
                  : code === 'RISK_REQUEST_INCOMPATIBLE'
                    ? 'incompatible'
                    : 'error',
          })
        }
        return
      }
      const parsed = parseRiskAssessment(body, projectId)
      if (!parsed) throw new Error('Invalid risk assessment.')
      if (!request.signal.aborted) {
        const id = record(body)?.assessmentId
        setState({
          status: 'ready',
          assessment: parsed,
          taskDataVersion,
          receivedAt: new Date(),
          id: typeof id === 'string' ? id : null,
        })
        pendingKey.current = null
        storeRiskKey(projectId, null)
        setReload(value => value + 1)
      }
    } catch {
      if (!request.signal.aborted) setState({ status: 'unknown' })
    } finally {
      active.current = null
    }
  }

  const assessment = latest
    ? state.status === 'ready' && state.id === latest.id
      ? state.assessment
      : detailedLatest ?? latest.assessment
    : state.status === 'ready' && !state.id
      ? state.assessment
      : null

  const scored = assessment?.status === 'scored' ? assessment : null
  const contributions = scored?.contributions ?? []
  const changed = contributions.filter(factor => factor.contribution !== 0)
  const neutral = contributions.filter(factor => factor.contribution === 0)
  const maxContribution = Math.max(
    1,
    Math.ceil(Math.max(0, ...changed.map(factor => Math.abs(factor.contribution)))),
  )

  const gaugeRadius = 56
  const gaugeCirc = 2 * Math.PI * gaugeRadius
  const gaugeProgress = scored ? Math.min(1, Math.max(0, scored.probability)) * gaugeCirc : 0

  return (
    <div className="risk-intelligence-stack">
      <Card ariaLabelledBy="project-risk-title">
        <div id="project-risk-panel">
          <CardHeader
            titleId="project-risk-title"
            title={
              <span className="action-group">
                <span>Nguy cơ công việc trễ hạn</span>
                <Badge tone="warning">PROPOSED DEMO · synthetic</Badge>
              </span>
            }
            subtitle="Ước lượng khả năng có ít nhất một Task mở đến hạn D+1–D+7 chưa hoàn thành vào cuối ngày hạn."
            actions={
              <div className="action-group">
                <Button
                  variant="secondary"
                  size="sm"
                  iconLeft="reload"
                  disabled={loading}
                  onClick={() => setReload(value => value + 1)}
                >
                  Tải lại
                </Button>
                <Button
                  variant="primary"
                  iconLeft="pulse"
                  loading={state.status === 'loading'}
                  disabled={state.status === 'unknown'}
                  onClick={() => void assess()}
                >
                  {state.status === 'loading'
                    ? 'Đang đánh giá…'
                    : assessment
                      ? 'Đánh giá lại'
                      : 'Đánh giá rủi ro'}
                </Button>
              </div>
            }
          />

          <CardBody>
            <div style={{ display: 'grid', gap: 18 }}>
              <div className="ui-alert ui-alert--warning">
                <div className="action-group">
                  <Icon name="info" size={16} />
                  <span>
                    <strong>PROPOSED DEMO.</strong> Mô hình <code>synthetic-logreg-v1</code> dùng dữ liệu tổng hợp. Kết quả trễ hạn Task chưa kiểm chứng trên dữ liệu thật và không đại diện cho xác suất bàn giao toàn dự án.
                  </span>
                </div>
              </div>

              {loading && (
                <div className="ui-skeleton-grid" role="status" aria-label="Đang tải lượt đánh giá gần nhất">
                  <Skeleton height={120} />
                </div>
              )}

              {state.status === 'loading' && (
                <p className="muted" role="status">
                  Đang chạy mô hình đánh giá rủi ro từ FastAPI…
                </p>
              )}

              {state.status === 'input-limit' && (
                <ErrorState message="Dữ liệu công việc của dự án vượt giới hạn của một lượt đánh giá." />
              )}

              {(state.status === 'error' || state.status === 'unknown' || state.status === 'incompatible') && (
                <ErrorState
                  message={
                    state.status === 'unknown'
                      ? 'Chưa xác nhận được lượt đánh giá. Hãy đối chiếu bằng cách thử lại.'
                      : state.status === 'incompatible'
                        ? 'Yêu cầu trước dùng hợp đồng khác. Hãy bắt đầu lượt đánh giá mới.'
                        : 'Chưa có kết quả mới đã lưu. Vui lòng thử lại.'
                  }
                  onRetry={() => void assess(state.status !== 'incompatible')}
                />
              )}

              {!loading && result?.status === 'unavailable' && (
                <p className="muted">Lịch sử đánh giá chưa khả dụng ở phiên bản này.</p>
              )}

              {!loading && (result?.status === 'error' || (result?.status === 'ready' && !history)) && (
                <ErrorState
                  message="Không tải được lịch sử đánh giá."
                  retryLabel="Thử tải lại"
                  onRetry={() => setReload(value => value + 1)}
                />
              )}

              {state.status === 'idle' && !loading && !assessment && (history || result?.status === 'unavailable') && (
                <EmptyState
                  icon="pulse"
                  title={
                    result?.status === 'unavailable'
                      ? 'Chưa có kết quả đánh giá cho phiên xem này'
                      : 'Chưa có lượt đánh giá rủi ro nào được lưu'
                  }
                  description="Bấm Đánh giá rủi ro để gửi snapshot công việc hiện tại qua FastAPI và lưu kết quả đầu tiên."
                  action={
                    <Button variant="primary" iconLeft="pulse" onClick={() => void assess()}>
                      Đánh giá rủi ro
                    </Button>
                  }
                />
              )}

              {assessment && (
                <div className="risk-overview-grid" role="status">
                  <div className="risk-gauge-card">
                    {scored ? (
                      <>
                        <svg className="risk-gauge-svg" viewBox="0 0 140 140" role="img" aria-label={`Xác suất mô hình ${percent.format(scored.probability)}`}>
                          <circle cx="70" cy="70" r={gaugeRadius} fill="none" stroke="#E2E8F0" strokeWidth="12" />
                          <circle
                            cx="70"
                            cy="70"
                            r={gaugeRadius}
                            fill="none"
                            stroke="#4F46E5"
                            strokeWidth="12"
                            strokeLinecap="round"
                            strokeDasharray={`${gaugeProgress} ${gaugeCirc}`}
                            transform="rotate(-90 70 70)"
                          />
                          <text x="70" y="68" textAnchor="middle" className="risk-gauge__value">
                            {percent.format(scored.probability)}
                          </text>
                          <text x="70" y="88" textAnchor="middle" className="risk-gauge__sub">
                            Xác suất mô hình
                          </text>
                        </svg>
                        <StatusBadge tone="primary" label={`Model: ${scored.modelVersion}`} />
                      </>
                    ) : (
                      <>
                        <span className="ui-empty__icon">
                          <Icon name="alert" size={22} />
                        </span>
                        <strong>
                          {assessment.status === 'missing_deadlines'
                            ? 'Chưa thể chấm điểm'
                            : 'Không có Task đến hạn'}
                        </strong>
                        <p className="muted">
                          {assessment.status === 'missing_deadlines'
                            ? `Có ${assessment.openTasksMissingDeadline} công việc đang mở thiếu hạn hoàn thành.`
                            : 'Không có công việc đang mở đến hạn trong 7 ngày tới.'}
                        </p>
                      </>
                    )}
                  </div>

                  <div style={{ display: 'grid', gap: 14 }}>
                    {latest && history?.freshness && (
                      <div className="ui-alert ui-alert--info">
                        <div style={{ display: 'grid', gap: 4 }}>
                          <div className="action-group">
                            <StatusBadge
                              tone={freshnessTone[history.freshness.status]}
                              label={freshnessLabels[history.freshness.status]}
                            />
                            <span className="muted">
                              Chụp lúc <time dateTime={latest.capturedAt}>{riskTime.format(new Date(latest.capturedAt))}</time> (VN)
                            </span>
                          </div>
                          {history.freshness.reasons.length > 0 && (
                            <span className="muted">
                              {history.freshness.reasons.map(reasonLabel).join(' · ')}
                            </span>
                          )}
                        </div>
                      </div>
                    )}

                    {!latest && state.status === 'ready' && (
                      <p className="muted">
                        {state.taskDataVersion === taskDataVersion
                          ? 'Kết quả tại lượt đánh giá'
                          : 'Kết quả lần đánh giá trước'}{' '}
                        · nhận lúc{' '}
                        <time dateTime={state.receivedAt.toISOString()}>
                          {receivedTime.format(state.receivedAt)}
                        </time>{' '}
                        (VN)
                      </p>
                    )}

                    <dl className="risk-meta-grid">
                      <div className="risk-meta-item">
                        <dt>Ngày đánh giá (VN)</dt>
                        <dd>
                          <time dateTime={assessment.assessmentDate}>
                            {formatCalendarDate(assessment.assessmentDate)}
                          </time>
                        </dd>
                      </div>
                      <div className="risk-meta-item">
                        <dt>Khoảng dự báo</dt>
                        <dd>7 ngày · D+1 đến D+7</dd>
                      </div>
                      <div className="risk-meta-item">
                        <dt>Task đủ điều kiện</dt>
                        <dd className="tabular-nums">{assessment.eligibleTaskCount} công việc</dd>
                      </div>
                      <div className="risk-meta-item">
                        <dt>Task mở thiếu hạn</dt>
                        <dd className="tabular-nums">{assessment.openTasksMissingDeadline} công việc</dd>
                      </div>
                    </dl>

                    <div className="action-group">
                      <Button variant="secondary" iconRight="arrow" onClick={onOpenResources}>
                        Xem phương án nguồn lực
                      </Button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </CardBody>
        </div>
      </Card>

      {!!contributions.length && (
        <Card ariaLabelledBy="risk-explanation-title">
          <CardHeader
            titleId="risk-explanation-title"
            title="Giải thích đóng góp vào điểm mô hình (XAI)"
            subtitle="Thang logit · Giá trị âm giảm điểm mô hình, giá trị dương tăng điểm mô hình"
            actions={
              <Button variant="secondary" size="sm" iconRight="arrow" onClick={onOpenResources}>
                Mở nguồn lực
              </Button>
            }
          />
          <CardBody>
            {changed.length > 0 ? (
              <div>
                <div className="risk-axis-bar" aria-hidden="true">
                  <span>Đặc trưng đầu vào</span>
                  <div className="risk-axis-scale">
                    <span>{signed.format(-maxContribution)}</span>
                    <strong>0</strong>
                    <span>{signed.format(maxContribution)}</span>
                  </div>
                  <span style={{ textAlign: 'right' }}>Đóng góp (logit)</span>
                </div>
                <dl className="risk-contributions">
                  {changed.map(factor => {
                    const isTopDriver = !!scored?.factors.includes(factor)
                    return (
                      <div
                        className="risk-contribution"
                        key={factor.label}
                        data-emphasis={isTopDriver}
                      >
                        <dt className="risk-contribution__label">
                          <span className="risk-contribution__title-row">
                            <span>{factor.label}</span>
                            {isTopDriver && (
                              <Badge tone={factor.contribution > 0 ? 'primary' : 'success'}>
                                Tác động nổi bật
                              </Badge>
                            )}
                            {factorHints[factor.label] && (
                              <Tooltip text={factorHints[factor.label]}>
                                <span style={{ color: 'var(--color-text-secondary)', cursor: 'help' }} tabIndex={0}>
                                  <Icon name="info" size={14} />
                                </span>
                              </Tooltip>
                            )}
                          </span>
                          <small className="muted">Giá trị đầu vào: {factor.value}</small>
                        </dt>
                        <dd className="risk-contribution__track" aria-hidden="true">
                          <span
                            className="risk-contribution__bar"
                            data-positive={factor.contribution >= 0}
                            style={{
                              width: `${(Math.abs(factor.contribution) / maxContribution) * 50}%`,
                            }}
                          />
                        </dd>
                        <div className="risk-contribution__num">
                          <strong
                            style={{
                              color:
                                factor.contribution > 0
                                  ? 'var(--color-primary)'
                                  : 'var(--color-success-text)',
                            }}
                          >
                            {signed.format(factor.contribution)}
                          </strong>
                          <small>
                            {factor.contribution > 0 ? 'Tăng điểm mô hình' : 'Giảm điểm mô hình'}
                          </small>
                        </div>
                      </div>
                    )
                  })}
                </dl>
              </div>
            ) : (
              <p className="muted">Các yếu tố của lượt này đều có đóng góp bằng 0.</p>
            )}

            {neutral.length > 0 && (
              <details className="risk-neutral">
                <summary>{neutral.length} yếu tố có đóng góp bằng 0</summary>
                <ul className="data-list" style={{ marginTop: 8, border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)' }}>
                  {neutral.map(factor => (
                    <li key={factor.label}>
                      <strong>{factor.label}</strong> · Giá trị {factor.value} · 0 logit
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </CardBody>
        </Card>
      )}

      {history && (
        <ProjectRiskHistory
          projectId={projectId}
          first={history}
          revision={revision}
          visible={visible}
        />
      )}
    </div>
  )
}
