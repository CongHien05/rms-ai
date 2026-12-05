import { apiFetch } from '../auth/session.ts'
import { useEffect, useRef, useState } from 'react'
import { formatCalendarDate } from '../layout/formatCalendarDate'
import { Icon } from '../layout/Icon'
import { parseRiskAssessment, type RiskAssessment } from './riskAssessmentResponse.ts'

type State =
  | { status: 'idle' | 'loading' | 'error' }
  | { status: 'ready'; assessment: RiskAssessment; taskDataVersion: number; receivedAt: Date }

const percent = new Intl.NumberFormat('vi-VN', { style: 'percent', maximumFractionDigits: 2 })

const signed = new Intl.NumberFormat('vi-VN', { signDisplay: 'exceptZero', maximumSignificantDigits: 3 })

const receivedTime = new Intl.DateTimeFormat('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', dateStyle: 'short', timeStyle: 'medium' })

export function ProjectRiskAssessment({ projectId, taskDataVersion, onOpenResources }: {
  readonly projectId: string; readonly taskDataVersion: number; onOpenResources: () => void;
}) {
  const [state, setState] = useState<State>({ status: 'idle' })
  const active = useRef<AbortController | null>(null)

  useEffect(() => () => active.current?.abort(), [])

  async function assess() {
    if (active.current) return
    const request = new AbortController()
    active.current = request
    setState({ status: 'loading' })

    try {
      const response = await apiFetch(`/api/projects/${projectId}/risk-assessments`, {
        method: 'POST',
        signal: request.signal,
      })
      if (!response.ok) throw new Error('Risk assessment failed.')
      const result = parseRiskAssessment(await response.json(), projectId)
      if (!result) throw new Error('Invalid risk assessment.')
      if (!request.signal.aborted) setState({ status: 'ready', assessment: result, taskDataVersion, receivedAt: new Date() })
    } catch {
      if (!request.signal.aborted) setState({ status: 'error' })
    } finally {
      active.current = null
    }
  }

  const assessment = state.status === 'ready' ? state.assessment : null
  const scored = assessment?.status === 'scored' ? assessment : null
  const contributions = scored?.contributions ?? []
  const changed = contributions.filter(factor => factor.contribution !== 0)
  const neutral = contributions.filter(factor => factor.contribution === 0)
  const maxContribution = Math.ceil(Math.max(0, ...changed.map(factor => Math.abs(factor.contribution))))

  return (
    <section className="panel project-risk-panel" id="project-risk-panel" aria-labelledby="project-risk-title">
      <div className="project-risk-panel__header">
        <div>
          <h2 id="project-risk-title">Nguy cơ công việc trễ hạn</h2>
          <p className="muted">Ước lượng khả năng có ít nhất một Task mở đến hạn D+1–D+7 và chưa xong vào cuối ngày hạn.</p>
        </div>
        <button className="button button--primary" type="button" disabled={state.status === 'loading'} onClick={() => void assess()}>
          <Icon name="pulse" size={16} /> {state.status === 'loading' ? 'Đang đánh giá…' : assessment ? 'Đánh giá lại' : 'Đánh giá rủi ro'}
        </button>
      </div>

      <p className="risk-disclaimer"><strong>PROPOSED DEMO.</strong> Mô hình dùng dữ liệu tổng hợp. Kết quả trễ hạn Task chưa được kiểm chứng hoặc hiệu chuẩn trên dữ liệu thật. Rủi ro bàn giao dự án là chỉ số riêng.</p>

      {state.status === 'idle' && <p className="empty-copy">Chưa có kết quả đánh giá cho phiên xem này.</p>}
      {state.status === 'loading' && <p role="status">Đang đánh giá rủi ro…</p>}
      {state.status === 'error' && (
        <div className="feedback-panel feedback-panel--error">
          <p role="alert">Dịch vụ đánh giá rủi ro chưa trả kết quả. Vui lòng thử lại.</p>
          <button className="button button--secondary button--sm" type="button" onClick={() => void assess()}>Thử lại</button>
        </div>
      )}

      {assessment && (
        <div className="project-risk-panel__content">
          <div className="project-risk-summary" role="status">
            {state.status === 'ready' && <p className="muted">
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
  )
}
