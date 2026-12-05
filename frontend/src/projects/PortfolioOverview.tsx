import { useState } from 'react'
import { freshnessLabels, isTimestamp, percent, readFreshness, readRiskItem, record, riskScore, riskTime } from './riskHistory.ts'
import { useRiskRead } from './useRiskRead.ts'
import './risk-intelligence.css'

const statuses = { TODO: 'Chưa làm', IN_PROGRESS: 'Đang làm', BLOCKED: 'Bị chặn', DONE: 'Hoàn thành' } as const
const totalsLabels = { projectCount: 'Dự án', sprintCount: 'Sprint', taskCount: 'Task', neverAssessedProjectCount: 'Chưa đánh giá',
  needsReassessmentProjectCount: 'Cần đánh giá lại', unscoredProjectCount: 'Lượt mới nhất chưa chấm điểm',
  unknownFreshnessProjectCount: 'Chưa xác định độ mới' }
const countKeys = Object.keys(totalsLabels) as (keyof typeof totalsLabels)[]

function count(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
}

function readCompletion(value: unknown) {
  const data = record(value)
  if (!data || !count(data.doneCount) || !count(data.totalTaskCount) ||
      !(data.ratio === null || (typeof data.ratio === 'number' && data.ratio >= 0 && data.ratio <= 1))) return null
  return data.ratio === null ? 'Chưa có Task (0/0)' : `${percent.format(data.ratio)} (${data.doneCount}/${data.totalTaskCount})`
}

function readPortfolio(value: unknown) {
  const raw = record(value)
  const totals = record(raw?.totals)
  const byStatus = record(totals?.tasksByStatus)
  const progress = readCompletion(totals?.completion)
  if (!raw || !totals || !byStatus || !progress || !isTimestamp(raw.asOf) || !countKeys.every(key => count(totals[key])) ||
      !Object.keys(statuses).every(key => count(byStatus[key])) || !Array.isArray(raw.items) ||
      !(raw.nextCursor === null || typeof raw.nextCursor === 'string')) return null
  const projects = []
  for (const item of raw.items) {
    const row = record(item)
    if (!row || typeof row.projectId !== 'string' || typeof row.name !== 'string' || !count(row.sprintCount) || !count(row.taskCount)) return null
    const freshness = readFreshness(row.freshness)
    const completion = readCompletion(row.completion)
    const latest = readRiskItem(row.latestAssessment, row.projectId)
    if (!freshness || !completion || (row.latestAssessment !== null && !latest)) return null
    projects.push({ id: row.projectId, name: row.name, sprintCount: row.sprintCount, taskCount: row.taskCount, freshness, completion, latest })
  }
  return { asOf: raw.asOf, next: raw.nextCursor, totals: totals as Record<keyof typeof totalsLabels, number>,
    byStatus: byStatus as Record<keyof typeof statuses, number>, progress, projects }
}

export function PortfolioOverview({ revision, onOpenRisk }: { revision: number; onOpenRisk: (id: string) => void }) {
  const [pages, setPages] = useState<(string | null)[]>([null])
  const [retry, setRetry] = useState(0)
  const cursor = pages.at(-1)
  const read = useRiskRead(`/api/portfolio/overview${cursor ? `?cursor=${encodeURIComponent(cursor)}` : ''}`, revision + retry)
  const portfolio = read.result?.status === 'ready' ? readPortfolio(read.result.body) : null
  if (read.result?.status === 'unavailable') return <p className="muted">Chỉ số danh mục chưa khả dụng ở phiên bản này.</p>
  if (!portfolio) return read.loading ? <p role="status">Đang tải danh mục dự án…</p> :
    <div className="feedback-panel feedback-panel--error"><p role="alert">Không tải được danh mục dự án.</p>
      <button className="button button--secondary" type="button" onClick={() => setRetry(value => value + 1)}>Thử tải danh mục</button></div>
  return <section className="panel risk-portfolio" aria-labelledby="portfolio-title">
    <div className="overview-heading"><h2 id="portfolio-title">Danh mục dự án</h2>
      <p className="muted">Kiểm tra lúc <time dateTime={portfolio.asOf}>{riskTime.format(new Date(portfolio.asOf))}</time> (VN)</p></div>
    {read.loading && <p role="status">Đang cập nhật danh mục…</p>}
    <dl className="project-risk-grid portfolio-totals">{countKeys.slice(0, 3).map(key =>
      <div key={key}><dt>{totalsLabels[key]}</dt><dd>{portfolio.totals[key]}</dd></div>)}
      <div><dt>Tiến độ</dt><dd>{portfolio.progress}</dd></div>
    </dl>
    <dl className="project-risk-grid portfolio-totals">{Object.entries(statuses).map(([key, label]) =>
      <div key={key}><dt>{label}</dt><dd>{portfolio.byStatus[key as keyof typeof statuses]}</dd></div>)}</dl>
    <dl className="project-risk-grid portfolio-totals">{countKeys.slice(3).map(key =>
      <div key={key}><dt>{totalsLabels[key]}</dt><dd>{portfolio.totals[key]}</dd></div>)}</dl>
    <p className="muted">Điểm Risk từng dự án là kết quả PROPOSED DEMO từ mô hình synthetic.</p>
    {!portfolio.projects.length && <p className="empty-copy">{pages.length === 1 ? 'Chưa có dự án trong danh mục.' : 'Không có dự án ở trang này.'}</p>}
    {!!portfolio.projects.length && <div className="risk-table-scroll" tabIndex={0} aria-label="Bảng chỉ số theo dự án">
      <table className="table portfolio-table" role="table"><thead><tr><th scope="col">Dự án</th><th scope="col">Sprint / Task</th>
        <th scope="col">Tiến độ</th><th scope="col">Risk gần nhất</th><th scope="col">Độ mới</th></tr></thead>
        <tbody>{portfolio.projects.map(project => <tr key={project.id}>
          <th scope="row"><button className="button button--quiet button--sm" type="button"
            onClick={() => onOpenRisk(project.id)}>{project.name}</button></th>
          <td data-label="Sprint / Task">{project.sprintCount} / {project.taskCount}</td><td data-label="Tiến độ">{project.completion}</td>
          <td data-label="Risk gần nhất">{project.latest ? <>{riskScore(project.latest.assessment)}<small>{project.latest.assessment.assessmentDate}</small></> : '—'}</td>
          <td data-label="Độ mới"><span className="portfolio-freshness" data-freshness={project.freshness.status}>{freshnessLabels[project.freshness.status]}</span></td>
        </tr>)}</tbody></table>
    </div>}
    {(pages.length > 1 || portfolio.next) && <div className="action-group">
      <button className="button button--secondary button--sm" type="button" disabled={pages.length <= 1 || read.loading}
        onClick={() => setPages(current => current.slice(0, -1))}>Trang trước</button>
      <span>Trang {pages.length}</span>
      <button className="button button--secondary button--sm" type="button" disabled={!portfolio.next || read.loading}
        onClick={() => setPages(current => [...current, portfolio.next])}>Trang sau</button>
    </div>}
  </section>
}
