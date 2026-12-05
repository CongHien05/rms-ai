import { apiFetch } from '../auth/session.ts'
import { useEffect, useRef, useState } from 'react'
import { formatCalendarDate } from '../layout/formatCalendarDate'
import { Icon } from '../layout/Icon'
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

const receivedTime = new Intl.DateTimeFormat('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', dateStyle: 'short', timeStyle: 'medium' })

export function ProjectRiskAssessment({ projectId, taskDataVersion, visible, onOpenResources }: {
  readonly projectId: string; readonly taskDataVersion: number; readonly visible: boolean; onOpenResources: () => void;
}) {
  const [state, setState] = useState<State>(() => ({ status: pendingRiskKey(projectId) ? 'unknown' : 'idle' }))
  const active = useRef<AbortController | null>(null)
  const pendingKey = useRef<string | null>(null)
  const [reload, setReload] = useState(0)
  const path = `/api/projects/${projectId}/risk-assessments`
  const revision = taskDataVersion + reload
  const { result, loading } = useRiskRead(visible ? path : null, revision)
  const history = result?.status === 'ready' && record(result.body)?.latest !== undefined
    ? readRiskPage(result.body, projectId) : null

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
          setState({ status: code === 'RISK_OUTCOME_UNKNOWN' ? 'unknown' : code === 'RISK_INPUT_LIMIT' ? 'input-limit' :
            code === 'RISK_REQUEST_INCOMPATIBLE' ? 'incompatible' : 'error' })
        }
        return
      }
      const result = parseRiskAssessment(body, projectId)
      if (!result) throw new Error('Invalid risk assessment.')
      if (!request.signal.aborted) {
        const id = record(body)?.assessmentId
        setState({ status: 'ready', assessment: result, taskDataVersion, receivedAt: new Date(), id: typeof id === 'string' ? id : null })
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

  const latest = history?.latest
  const assessment = latest
    ? (state.status === 'ready' && state.id === latest.id ? state.assessment : latest.assessment)
    : state.status === 'ready' && !state.id ? state.assessment : null
  const scored = assessment?.status === 'scored' ? assessment : null
  const contributions = scored?.contributions ?? []
  const changed = contributions.filter(factor => factor.contribution !== 0)
  const neutral = contributions.filter(factor => factor.contribution === 0)
  const maxContribution = Math.ceil(Math.max(0, ...changed.map(factor => Math.abs(factor.contribution))))

  return <div className="risk-intelligence-stack">
    <section className="panel project-risk-panel" id="project-risk-panel" aria-labelledby="project-risk-title">
      <div className="project-risk-panel__header">
        <div>
          <h2 id="project-risk-title">Nguy cơ công việc trễ hạn</h2>
          <p className="muted">Ước lượng khả năng có ít nhất một Task mở đến hạn D+1–D+7 và chưa xong vào cuối ngày hạn.</p>
        </div>
        <button className="button button--primary" type="button" disabled={state.status === 'loading' || state.status === 'unknown'} onClick={() => void assess()}>
          <Icon name="pulse" size={16} /> {state.status === 'loading' ? 'Đang đánh giá…' : assessment ? 'Đánh giá lại' : 'Đánh giá rủi ro'}
        </button>
      </div>

      <p className="risk-disclaimer"><strong>PROPOSED DEMO.</strong> Mô hình dùng dữ liệu tổng hợp. Kết quả trễ hạn Task chưa được kiểm chứng hoặc hiệu chuẩn trên dữ liệu thật. Rủi ro bàn giao dự án là chỉ số riêng.</p>

      {loading && <p role="status">Đang tải lượt đánh giá gần nhất…</p>}
      {state.status === 'idle' && !loading && !assessment && (history || result?.status === 'unavailable') && <p className="empty-copy">
        {result?.status === 'unavailable' ? 'Chưa có kết quả đánh giá cho phiên xem này.' : 'Chưa có lượt đánh giá đã lưu.'}</p>}
      {state.status === 'loading' && <p role="status">Đang đánh giá rủi ro…</p>}
      {state.status === 'input-limit' && <p className="feedback-panel feedback-panel--error" role="alert">
        Dữ liệu công việc của dự án vượt giới hạn của một lượt đánh giá.</p>}
      {(state.status === 'error' || state.status === 'unknown' || state.status === 'incompatible') && (
        <div className="feedback-panel feedback-panel--error">
          <p role="alert">{state.status === 'unknown' ? 'Chưa xác nhận được lượt đánh giá. Hãy đối chiếu bằng cách thử lại.' :
            state.status === 'incompatible' ? 'Yêu cầu trước dùng hợp đồng khác. Hãy bắt đầu lượt đánh giá mới.' :
              'Chưa có kết quả mới đã lưu. Vui lòng thử lại.'}</p>
          <button className="button button--secondary button--sm" type="button"
            onClick={() => void assess(state.status !== 'incompatible')}>Thử lại</button>
        </div>
      )}
      {!loading && result?.status === 'unavailable' && <p className="muted">Lịch sử đánh giá chưa khả dụng ở phiên bản này.</p>}
      {!loading && (result?.status === 'error' || (result?.status === 'ready' && !history)) &&
        <div className="feedback-panel feedback-panel--error"><p role="alert">Không tải được lịch sử đánh giá.</p>
          <button className="button button--secondary button--sm" type="button" onClick={() => setReload(value => value + 1)}>Thử tải lại</button></div>}

      {assessment && (
        <div className="project-risk-panel__content">
          <div className="project-risk-summary" role="status">
            {latest && history?.freshness && <div>
              <p><strong>{history.freshness.status === 'needs_reassessment' && 'Kết quả lần đánh giá trước · '}
                {freshnessLabels[history.freshness.status]}</strong> · Chụp lúc{' '}
                <time dateTime={latest.capturedAt}>{riskTime.format(new Date(latest.capturedAt))}</time> (giờ Việt Nam)</p>
              <p className="muted">{history.freshness.reasons.map(reasonLabel).join(' · ')}{history.freshness.reasons.length ? ' · ' : ''}
                Kiểm tra lúc {riskTime.format(new Date(history.asOf))}</p>
              <button className="button button--quiet button--sm" type="button" disabled={loading}
                onClick={() => setReload(value => value + 1)}>Tải lại lịch sử</button>
            </div>}
            {!latest && state.status === 'ready' && <p className="muted">
              {state.taskDataVersion === taskDataVersion ? 'Kết quả tại lượt đánh giá' : 'Kết quả lần đánh giá trước'} · nhận lúc{' '}
              <time dateTime={state.receivedAt.toISOString()}>{receivedTime.format(state.receivedAt)}</time> (giờ Việt Nam).
            </p>}
            {scored && <div className="risk-score">
              <div className="muted">Xác suất mô hình ước lượng</div>
              <strong>{percent.format(scored.probability)}</strong>
              <progress aria-label="Xác suất mô hình ước lượng" max={1} value={scored.probability} />
            </div>}
            <dl className="project-risk-grid">
              <div><dt>Ngày đánh giá (giờ Việt Nam)</dt><dd><time dateTime={assessment.assessmentDate}>{formatCalendarDate(assessment.assessmentDate)}</time></dd></div>
              <div><dt>Khoảng dự báo</dt><dd>7 ngày · D+1 đến D+7</dd></div>
              {scored && <div><dt>Phiên bản mô hình</dt><dd><code>{scored.modelVersion}</code></dd></div>}
            </dl>
            {assessment.status === 'missing_deadlines' && <p className="risk-disclaimer">
              Chưa đủ dữ liệu. Có {assessment.openTasksMissingDeadline} công việc đang mở thiếu hạn hoàn thành.
            </p>}
            {assessment.status === 'no_tasks_due_in_window' && <p className="empty-copy">
              Không có công việc đang mở đến hạn trong 7 ngày tới.
            </p>}
          </div>
          {!!contributions.length && (
            <section className="risk-explanation" aria-labelledby="risk-explanation-title">
              <div className="overview-heading"><h3 id="risk-explanation-title">Đóng góp vào điểm mô hình</h3>
                <button type="button" className="button button--secondary button--sm" onClick={onOpenResources}>Mở nguồn lực <Icon name="arrow" size={15} /></button>
              </div>
              {changed.length > 0 ? <>
              <div className="risk-contribution risk-axis">
                <span className="muted">Thang logit · Âm giảm điểm, dương tăng điểm</span>
                <div className="risk-axis__scale"><div><span>{signed.format(-maxContribution)}</span><strong>0</strong><span>{signed.format(maxContribution)}</span></div></div>
              </div>
              <dl className="risk-contributions">
                {changed.map(factor => (
                  <div className="risk-contribution" key={factor.label} data-emphasis={scored?.factors.includes(factor)}>
                    <dt>{factor.label}<small>Giá trị: {factor.value}</small></dt>
                    <dd>
                      <span className="risk-contribution__track" aria-hidden="true">
                        <span data-positive={factor.contribution >= 0}
                          style={{ width: `${Math.abs(factor.contribution) / maxContribution * 50}%` }} />
                      </span>
                      <span className="risk-contribution__value">
                        <strong>{signed.format(factor.contribution)}</strong>
                        <small>{factor.contribution > 0 ? 'Tăng điểm mô hình' : 'Giảm điểm mô hình'}</small>
                      </span>
                    </dd>
                  </div>
                ))}
              </dl>
              </> : <p className="muted">Các yếu tố của lượt này đều có đóng góp bằng 0.</p>}
              {neutral.length > 0 && <details className="risk-neutral">
                <summary>{neutral.length} yếu tố có đóng góp bằng 0</summary>
                <ul className="data-list">{neutral.map(factor => <li key={factor.label}>{factor.label} · Giá trị {factor.value} · 0 logit</li>)}</ul>
              </details>}
            </section>
          )}
          {contributions.length === 0 && <div><button type="button" className="button button--secondary" onClick={onOpenResources}>Mở nguồn lực <Icon name="arrow" size={15} /></button></div>}
        </div>
      )}
    </section>
    {history && <ProjectRiskHistory projectId={projectId} first={history} revision={revision} visible={visible} />}
  </div>
}
