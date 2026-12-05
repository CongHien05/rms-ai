import { useState } from 'react'
import { featureLabels } from './riskAssessmentResponse.ts'
import { readRiskItem, readRiskPage, reasonLabel, record, riskScore, riskTime, trendSegments,
  type RiskItem } from './riskHistory.ts'
import { useRiskRead } from './useRiskRead.ts'
import './risk-intelligence.css'

type Page = NonNullable<ReturnType<typeof readRiskPage>>
const decimal = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 3 })
const signed = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 3, signDisplay: 'exceptZero' })
const featureEntries = Object.entries(featureLabels)

export function ProjectRiskHistory({ projectId, first, revision, visible }: {
  projectId: string; first: Page; revision: number; visible: boolean;
}) {
  const [cursors, setCursors] = useState<(string | null)[]>([null])
  const [detail, setDetail] = useState<string | null>(null)
  const [base, setBase] = useState<RiskItem | null>(null)
  const [target, setTarget] = useState<RiskItem | null>(null)
  const [comparing, setComparing] = useState(false)
  const [retry, setRetry] = useState(0)
  const cursor = cursors.at(-1)
  const path = `/api/projects/${projectId}/risk-assessments`
  const historyRead = useRiskRead(visible && cursor ? `${path}?cursor=${encodeURIComponent(cursor)}` : null, revision + retry)
  const detailRead = useRiskRead(visible && detail ? `${path}/${detail}` : null, revision + retry)
  const comparisonRead = useRiskRead(visible && comparing && base && target && base.id !== target.id
    ? `${path}/comparison?baseId=${base.id}&targetId=${target.id}` : null, revision + retry)
  const page = cursor ? parsePage(historyRead.result, projectId) : first

  return <>
    <section className="panel risk-history" aria-labelledby="risk-history-title">
      <h3 id="risk-history-title">Lịch sử đánh giá Risk</h3>
      {!first.items.length && <p className="empty-copy">Chưa có lượt đánh giá đã lưu.</p>}
      {historyRead.loading && <p role="status">Đang tải trang lịch sử…</p>}
      {!historyRead.loading && !page && <ReadError retry={() => setRetry(value => value + 1)} />}
      {page && page.items.length > 0 && <>
        <div className="risk-table-scroll" tabIndex={0} aria-label="Bảng lịch sử đánh giá">
          <table className="table"><thead><tr>
            <th scope="col">Chụp lúc (VN)</th><th scope="col">Kết quả</th><th scope="col">Thao tác</th>
          </tr></thead><tbody>{page.items.map(item => <tr key={item.id}>
            <th scope="row"><time dateTime={item.capturedAt}>{riskTime.format(new Date(item.capturedAt))}</time></th>
            <td>{riskScore(item.assessment)}</td>
            <td><div className="action-group risk-history-actions">
              <button type="button" className="button button--quiet button--sm" aria-pressed={detail === item.id}
                onClick={() => setDetail(item.id)}>Chi tiết</button>
              <button type="button" className="button button--quiet button--sm" aria-pressed={base?.id === item.id}
                onClick={() => { setBase(item); setComparing(false) }}>Đặt mốc</button>
              <button type="button" className="button button--quiet button--sm" aria-pressed={target?.id === item.id}
                onClick={() => { setTarget(item); setComparing(false) }}>Đặt đích</button>
            </div></td>
          </tr>)}</tbody></table>
        </div>
        <div className="action-group">
          <button type="button" className="button button--secondary button--sm" disabled={cursors.length === 1 || historyRead.loading}
            onClick={() => setCursors(current => current.slice(0, -1))}>Trang trước</button>
          <span>Trang {cursors.length}</span>
          <button type="button" className="button button--secondary button--sm" disabled={!page.nextCursor || historyRead.loading}
            onClick={() => setCursors(current => [...current, page.nextCursor])}>Trang sau</button>
        </div>
      </>}
      {!!first.items.length && <div className="risk-compare-controls">
        <p><strong>Mốc:</strong> {base ? riskTime.format(new Date(base.capturedAt)) : 'Chưa chọn'} ·{' '}
          <strong>Đích:</strong> {target ? riskTime.format(new Date(target.capturedAt)) : 'Chưa chọn'}</p>
        <button type="button" className="button button--primary" disabled={!base || !target || base.id === target.id}
          onClick={() => setComparing(true)}>So sánh hai lượt</button>
      </div>}
    </section>
    {detail && <section className="panel risk-history" aria-labelledby="risk-detail-title">
      <div className="overview-heading"><h3 id="risk-detail-title">Chi tiết lượt đánh giá</h3>
        <button type="button" className="button button--quiet button--sm" onClick={() => setDetail(null)}>Đóng chi tiết</button></div>
      {detailRead.loading ? <p role="status">Đang tải chi tiết…</p> : <RiskDetail projectId={projectId}
        value={detailRead.result?.status === 'ready' ? detailRead.result.body : null} retry={() => setRetry(v => v + 1)} />}
    </section>}
    {comparing && <section className="panel risk-history" aria-labelledby="risk-comparison-title">
      <div className="overview-heading"><h3 id="risk-comparison-title">So sánh lượt đánh giá</h3>
        <button type="button" className="button button--quiet button--sm" onClick={() => {
          setBase(target); setTarget(base)
        }}>Đảo chiều</button></div>
      {comparisonRead.loading ? <p role="status">Đang tải so sánh…</p> : <RiskComparison projectId={projectId}
        value={comparisonRead.result?.status === 'ready' ? comparisonRead.result.body : null} retry={() => setRetry(v => v + 1)} />}
    </section>}
    <RiskTrend items={first.items} />
  </>
}

function parsePage(result: ReturnType<typeof useRiskRead>['result'], projectId: string) {
  return result?.status === 'ready' ? readRiskPage(result.body, projectId) : null
}

function ReadError({ retry }: { retry: () => void }) {
  return <div className="feedback-panel feedback-panel--error"><p role="alert">Không tải được dữ liệu đánh giá.</p>
    <button type="button" className="button button--secondary button--sm" onClick={retry}>Thử tải lại</button></div>
}

function RiskDetail({ value, projectId, retry }: { value: unknown; projectId: string; retry: () => void }) {
  const item = readRiskItem(value, projectId)
  if (!item) return <ReadError retry={retry} />
  const data = record(value)
  const features = record(data?.featureValues)
  const terms = item.assessment.status === 'scored' ? item.assessment.contributions : undefined
  return <>
    <p><strong>{riskScore(item.assessment)}</strong> · {item.assessment.modelVersion ?? 'Chưa chấm điểm'}</p>
    <p>Chụp <time dateTime={item.capturedAt}>{riskTime.format(new Date(item.capturedAt))}</time> · Hoàn tất{' '}
      <time dateTime={item.completedAt}>{riskTime.format(new Date(item.completedAt))}</time> (giờ Việt Nam)</p>
    <p>Ngày đánh giá {item.assessment.assessmentDate} · D+1–D+7 · {item.assessment.eligibleTaskCount} Task đủ điều kiện ·{' '}
      {item.assessment.openTasksMissingDeadline} Task mở thiếu hạn</p>
    {features && <p className="muted">{data?.featureProvenance === 'verified_upstream'
      ? 'Feature đã đối chiếu với phản hồi mô hình.' : 'Feature tính từ dữ liệu đã gửi mô hình.'}</p>}
    <FeatureTable title="Feature và đóng góp XAI" render={(key, label) => [numeric(features?.[key], decimal),
      numeric(terms?.find(term => term.label === label)?.contribution, signed)]} columns={['Giá trị', 'Đóng góp (logit)']} />
  </>
}

function RiskComparison({ value, projectId, retry }: { value: unknown; projectId: string; retry: () => void }) {
  const data = record(value)
  const base = readRiskItem(data?.base, projectId)
  const target = readRiskItem(data?.target, projectId)
  if (!base || !target) return <ReadError retry={retry} />
  const compatibility = record(data?.compatibility)
  const reasons = [...new Set(Object.values(compatibility ?? {}).filter((item): item is string => typeof item === 'string'))]
  return <>
    <dl className="project-risk-grid">{([['Mốc', base], ['Đích', target]] as const).map(([label, item]) =>
      <div key={label}><dt>{label} · {riskTime.format(new Date(item.capturedAt))}</dt>
        <dd>{riskScore(item.assessment)} · {item.assessment.modelVersion ?? 'Chưa chấm điểm'}</dd></div>)}</dl>
    <p><strong>Chênh lệch xác suất:</strong>{' '}{typeof data?.probabilityDelta === 'number'
      ? `${signed.format(data.probabilityDelta * 100)} điểm phần trăm` : 'Không khả dụng'}</p>
    {!!reasons.length && <p className="muted">{reasons.map(reasonLabel).join(' · ')}</p>}
    <FeatureTable title="Biến động feature" render={key => [numeric(record(record(data?.base)?.featureValues)?.[key], decimal),
      numeric(record(record(data?.target)?.featureValues)?.[key], decimal), numeric(delta(data?.features, key), signed),
      numeric(delta(data?.contributions, key), signed)]} columns={['Mốc', 'Đích', 'Δ feature', 'Δ logit']} />
    <p className="muted">Các chênh lệch mô tả hai snapshot và điểm mô hình. Chúng chưa xác định nguyên nhân của biến động Risk.</p>
  </>
}

function delta(value: unknown, name: string) {
  return Array.isArray(value) ? record(value.find(item => record(item)?.featureName === name))?.delta : null
}
function numeric(value: unknown, formatter: Intl.NumberFormat) {
  return typeof value === 'number' && Number.isFinite(value) ? formatter.format(value) : '—'
}

function FeatureTable({ title, columns, render }: { title: string; columns: string[]; render: (key: string, label: string) => string[] }) {
  return <div className="risk-table-scroll" tabIndex={0} aria-label={title}><table className="table risk-feature-table" role="table">
    <thead><tr><th scope="col">Feature</th>{columns.map(label => <th scope="col" key={label}>{label}</th>)}</tr></thead>
    <tbody>{featureEntries.map(([key, label]) => <tr key={key}><th scope="row">{label}</th>
      {render(key, label).map((cell, index) => <td data-label={columns[index]} key={columns[index]}>{cell}</td>)}</tr>)}</tbody>
  </table></div>
}

function RiskTrend({ items }: { items: RiskItem[] }) {
  const segments = trendSegments(items)
  const chronological = [...items].reverse()
  const times = chronological.map(item => Date.parse(item.capturedAt))
  const duration = times.length > 1 ? times.at(-1)! - times[0] : 0
  const x = (index: number) => 52 + 520 * (duration > 0 ? (times[index] - times[0]) / duration :
    index / Math.max(items.length - 1, 1))
  const y = (score: number) => 155 - score * 135
  return <section className="panel risk-history" aria-labelledby="risk-trend-title">
    <h3 id="risk-trend-title">Xu hướng Risk của dự án</h3>
    {segments.length ? <>
      <p className="muted">Tối đa 25 lượt gần nhất. Đường ngắt khi chưa có điểm hoặc không cùng mô hình đã xác minh.</p>
      <svg className="risk-trend" viewBox="0 0 600 180" role="img" aria-label="Xác suất mô hình từ lượt cũ đến lượt mới">
        {[0, .5, 1].map(score => <g key={score}><line x1="50" x2="580" y1={y(score)} y2={y(score)} />
          <text x="8" y={y(score) + 4}>{score * 100}%</text></g>)}
        {chronological.map((item, index) => item.assessment.probability === null
          ? <line key={item.id} className="risk-trend-gap" x1={x(index)} x2={x(index)} y1="20" y2="155" /> : null)}
        {segments.map(segment => <g key={segment[0].index}><polyline points={segment.map(p => `${x(p.index)},${y(p.score)}`).join(' ')} />
          {segment.map(p => <circle key={p.index} cx={x(p.index)} cy={y(p.score)} r="4"><title>
            {riskTime.format(new Date(chronological[p.index].capturedAt))} · {riskScore(chronological[p.index].assessment)}
          </title></circle>)}</g>)}
      </svg>
      <p className="risk-trend-dates muted"><time dateTime={chronological[0].capturedAt}>{riskTime.format(new Date(chronological[0].capturedAt))}</time>
        {chronological.length > 1 && <time dateTime={chronological.at(-1)!.capturedAt}>{riskTime.format(new Date(chronological.at(-1)!.capturedAt))}</time>}</p>
    </> : <p className="empty-copy">{items.length ? 'Các lượt gần nhất chưa có điểm xác suất.' : 'Chưa có dữ liệu xu hướng.'}</p>}
  </section>
}
