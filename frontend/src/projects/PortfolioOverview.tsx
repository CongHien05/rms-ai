import { useState } from 'react'
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  DataTable,
  EmptyState,
  ErrorState,
  KpiCard,
  ProgressBar,
  SearchInput,
  Select,
  Skeleton,
  StatusBadge,
} from '../components/ui'
import { formatCalendarDate } from '../layout/formatCalendarDate'
import { matchesProjectName } from './projectNavigation'
import { portfolioStatuses, readPortfolio } from './portfolioOverviewData.ts'
import {
  freshnessLabels,
  percent,
  riskScore,
  riskTime,
} from './riskHistory.ts'
import { useRiskRead } from './useRiskRead.ts'
import './risk-intelligence.css'

const statuses = portfolioStatuses

const freshnessTone = {
  never_assessed: 'neutral' as const,
  needs_reassessment: 'warning' as const,
  current: 'success' as const,
  unknown: 'info' as const,
}

export function PortfolioOverview({
  revision,
  onOpenProject,
  onOpenRisk,
}: {
  revision: number
  onOpenProject: (id: string) => void
  onOpenRisk: (id: string) => void
}) {
  const [pages, setPages] = useState<(string | null)[]>([null])
  const [retry, setRetry] = useState(0)
  const [hoveredStatus, setHoveredStatus] = useState<keyof typeof statuses | null>(null)
  const [query, setQuery] = useState('')
  const [freshnessFilter, setFreshnessFilter] = useState<
    'all' | 'needs_reassessment' | 'never_assessed' | 'unscored' | 'current'
  >('all')
  const [sortBy, setSortBy] = useState<'name-asc' | 'risk-desc' | 'progress-desc' | 'tasks-desc'>('name-asc')
  const cursor = pages.at(-1)
  const read = useRiskRead(
    `/api/portfolio/overview${cursor ? `?cursor=${encodeURIComponent(cursor)}` : ''}`,
    revision + retry,
  )
  const portfolio = read.result?.status === 'ready' ? readPortfolio(read.result.body) : null

  if (read.result?.status === 'unavailable') {
    return <p className="muted">Chỉ số danh mục chưa khả dụng ở phiên bản này.</p>
  }

  if (!portfolio) {
    if (read.loading) {
      return (
        <div className="portfolio-stack" role="status" aria-label="Đang tải danh mục dự án">
          <div className="portfolio-kpi-row">
            {[1, 2, 3, 4].map(item => (
              <div className="ui-kpi" key={item}>
                <Skeleton height={14} width="55%" />
                <Skeleton height={28} width="45%" />
                <Skeleton height={12} width="70%" />
              </div>
            ))}
          </div>
          <Card>
            <CardBody>
              <Skeleton height={180} />
            </CardBody>
          </Card>
        </div>
      )
    }
    return (
      <ErrorState
        message="Không tải được danh mục dự án."
        retryLabel="Thử tải danh mục"
        onRetry={() => setRetry(value => value + 1)}
      />
    )
  }

  const totalTasks = portfolio.totals.taskCount
  const attentionCount =
    portfolio.totals.neverAssessedProjectCount + portfolio.totals.needsReassessmentProjectCount
  const attentionProjects = portfolio.projects.filter(
    p => p.freshness.status === 'never_assessed' || p.freshness.status === 'needs_reassessment',
  )
  const isPaginated = pages.length > 1 || !!portfolio.next
  const filteredProjects = portfolio.projects
    .filter(p => matchesProjectName(p.name, query))
    .filter(p => {
      if (freshnessFilter === 'all') return true
      if (freshnessFilter === 'unscored') return p.latest !== null && p.latest.assessment.probability === null
      return p.freshness.status === freshnessFilter
    })
    .sort((a, b) => {
      if (sortBy === 'risk-desc') {
        return (b.latest?.assessment.probability ?? -1) - (a.latest?.assessment.probability ?? -1)
      }
      if (sortBy === 'progress-desc') {
        return (b.completion.ratio ?? -1) - (a.completion.ratio ?? -1)
      }
      if (sortBy === 'tasks-desc') {
        return b.taskCount - a.taskCount
      }
      return a.name.localeCompare(b.name, 'vi')
    })

  const donutRadius = 46
  const donutCircumference = 2 * Math.PI * donutRadius
  let offset = 0
  const donutSlices = (Object.keys(statuses) as (keyof typeof statuses)[]).map(key => {
    const val = portfolio.byStatus[key]
    const ratio = totalTasks > 0 ? val / totalTasks : 0
    const length = ratio * donutCircumference
    const slice = {
      key,
      label: statuses[key].label,
      color: statuses[key].color,
      tone: statuses[key].tone,
      value: val,
      pct: totalTasks > 0 ? Math.round(ratio * 100) : 0,
      dasharray: `${length} ${donutCircumference}`,
      dashoffset: -offset,
    }
    offset += length
    return slice
  })
  const activeSlice = hoveredStatus
    ? donutSlices.find(slice => slice.key === hoveredStatus) ?? null
    : null

  return (
    <div className="portfolio-stack">
      <div className="portfolio-kpi-row">
        <KpiCard
          label="Dự án đang quản lý"
          value={portfolio.totals.projectCount}
          meta={`${portfolio.totals.sprintCount} Sprint đang theo dõi`}
          icon="folder"
          tone="primary"
        />
        <KpiCard
          label="Tổng công việc"
          value={portfolio.totals.taskCount}
          meta={`${portfolio.byStatus.DONE} hoàn thành · ${portfolio.byStatus.BLOCKED} bị chặn`}
          icon="tasks"
          tone="info"
        />
        <KpiCard
          label="Tiến độ danh mục"
          value={
            portfolio.progress.ratio === null ? '0%' : percent.format(portfolio.progress.ratio)
          }
          meta={
            <div style={{ display: 'grid', gap: 6, marginTop: 4 }}>
              <span>
                {portfolio.progress.doneCount}/{portfolio.progress.totalTaskCount} công việc hoàn thành
              </span>
              <ProgressBar
                value={portfolio.progress.doneCount}
                max={Math.max(1, portfolio.progress.totalTaskCount)}
                label="Tiến độ hoàn thành công việc danh mục"
                tone="success"
              />
            </div>
          }
          icon="check"
          tone="success"
        />
        <KpiCard
          label="Dự án cần chú ý Risk"
          value={attentionCount}
          meta={`${portfolio.totals.neverAssessedProjectCount} chưa đánh giá · ${portfolio.totals.needsReassessmentProjectCount} cần đánh giá lại`}
          icon="pulse"
          tone={attentionCount > 0 ? 'warning' : 'success'}
        />
      </div>

      <div className="portfolio-analytics-grid">
        <Card ariaLabelledBy="portfolio-task-dist-title">
          <CardHeader
            titleId="portfolio-task-dist-title"
            title="Phân bố trạng thái công việc"
            subtitle="Tổng hợp toàn bộ công việc thuộc danh mục PM"
          />
          <CardBody>
            <div className="task-dist-layout">
              <div className="task-donut-wrap">
                <svg className="task-donut" viewBox="0 0 120 120" role="img" aria-label="Biểu đồ phân bố trạng thái Task">
                  <circle cx="60" cy="60" r={donutRadius} fill="none" stroke="#F1F5F9" strokeWidth="14" />
                  {totalTasks > 0 &&
                    donutSlices.map(slice => {
                      const isActive = hoveredStatus === slice.key
                      const dimmed = hoveredStatus !== null && !isActive
                      return (
                        <circle
                          key={slice.key}
                          cx="60"
                          cy="60"
                          r={donutRadius}
                          fill="none"
                          stroke={slice.color}
                          strokeWidth={isActive ? 16 : 13.5}
                          opacity={dimmed ? 0.32 : 1}
                          strokeDasharray={slice.dasharray}
                          strokeDashoffset={slice.dashoffset}
                          transform="rotate(-90 60 60)"
                          style={{ transition: 'stroke-width 150ms ease, opacity 150ms ease', cursor: 'pointer' }}
                          onMouseEnter={() => setHoveredStatus(slice.key)}
                          onMouseLeave={() => setHoveredStatus(null)}
                        />
                      )
                    })}
                </svg>
                <div className="task-donut__center">
                  <strong>{activeSlice ? activeSlice.value : totalTasks}</strong>
                  <span>{activeSlice ? `${activeSlice.label} · ${activeSlice.pct}%` : 'Task'}</span>
                </div>
              </div>

              <div className="task-dist-legend">
                {donutSlices.map(slice => (
                  <div
                    className="task-dist-row"
                    key={slice.key}
                    data-active={hoveredStatus === slice.key || undefined}
                    tabIndex={0}
                    onMouseEnter={() => setHoveredStatus(slice.key)}
                    onMouseLeave={() => setHoveredStatus(null)}
                    onFocus={() => setHoveredStatus(slice.key)}
                    onBlur={() => setHoveredStatus(null)}
                  >
                    <div className="task-dist-row__label">
                      <span className="task-dist-dot" style={{ backgroundColor: slice.color }} />
                      <span>{slice.label}</span>
                    </div>
                    <div className="task-dist-row__stats tabular-nums">
                      <strong>{slice.value}</strong>
                      <span className="muted">({slice.pct}%)</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </CardBody>
        </Card>

        <Card ariaLabelledBy="portfolio-risk-health-title">
          <CardHeader
            titleId="portfolio-risk-health-title"
            title="Tình trạng đánh giá Risk"
            subtitle={
              <>
                Cập nhật lúc{' '}
                <time dateTime={portfolio.asOf}>{riskTime.format(new Date(portfolio.asOf))}</time> (VN)
              </>
            }
            actions={<Badge tone="warning">PROPOSED DEMO · synthetic</Badge>}
          />
          <CardBody>
            <div className="risk-health-stats">
              <button
                type="button"
                className="risk-health-chip risk-health-chip--interactive"
                data-tone="neutral"
                aria-pressed={freshnessFilter === 'never_assessed'}
                onClick={() =>
                  setFreshnessFilter(current => (current === 'never_assessed' ? 'all' : 'never_assessed'))
                }
              >
                <span className="muted">Chưa đánh giá</span>
                <strong className="tabular-nums">{portfolio.totals.neverAssessedProjectCount}</strong>
              </button>
              <button
                type="button"
                className="risk-health-chip risk-health-chip--interactive"
                data-tone={portfolio.totals.needsReassessmentProjectCount > 0 ? 'warning' : 'neutral'}
                aria-pressed={freshnessFilter === 'needs_reassessment'}
                onClick={() =>
                  setFreshnessFilter(current =>
                    current === 'needs_reassessment' ? 'all' : 'needs_reassessment',
                  )
                }
              >
                <span className="muted">Cần đánh giá lại</span>
                <strong className="tabular-nums">{portfolio.totals.needsReassessmentProjectCount}</strong>
              </button>
              <button
                type="button"
                className="risk-health-chip risk-health-chip--interactive"
                data-tone={portfolio.totals.unscoredProjectCount > 0 ? 'info' : 'neutral'}
                aria-pressed={freshnessFilter === 'unscored'}
                onClick={() =>
                  setFreshnessFilter(current => (current === 'unscored' ? 'all' : 'unscored'))
                }
              >
                <span className="muted">Chưa chấm điểm</span>
                <strong className="tabular-nums">{portfolio.totals.unscoredProjectCount}</strong>
              </button>
              <div
                className="risk-health-chip"
                data-tone={portfolio.totals.unknownFreshnessProjectCount > 0 ? 'info' : 'neutral'}
              >
                <span className="muted">Chưa rõ độ mới</span>
                <strong className="tabular-nums">{portfolio.totals.unknownFreshnessProjectCount}</strong>
              </div>
            </div>

            <div className="risk-attention-list">
              <p className="risk-attention-list__title">Dự án cần kiểm tra Risk trên trang này</p>
              {attentionProjects.length === 0 ? (
                <p className="muted">Các dự án trên trang hiện tại đều có kết quả đánh giá phù hợp.</p>
              ) : (
                <ul>
                  {attentionProjects.slice(0, 4).map(project => (
                    <li key={project.id}>
                      <div className="risk-attention-item__info">
                        <button
                          type="button"
                          className="portfolio-project-link"
                          onClick={() => onOpenProject(project.id)}
                        >
                          {project.name}
                        </button>
                        <StatusBadge
                          tone={freshnessTone[project.freshness.status]}
                          label={freshnessLabels[project.freshness.status]}
                        />
                      </div>
                      <Button
                        variant="secondary"
                        size="sm"
                        iconLeft="pulse"
                        onClick={() => onOpenRisk(project.id)}
                      >
                        Đánh giá
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </CardBody>
        </Card>
      </div>

      <Card ariaLabelledBy="portfolio-title">
        <CardHeader
          titleId="portfolio-title"
          title="Tổng quan tiến độ & Risk từng dự án"
          subtitle="Điểm Risk từng dự án là kết quả PROPOSED DEMO từ mô hình synthetic cho Task mở D+1–D+7."
          actions={
            <Badge tone="neutral">
              {isPaginated
                ? `Hiển thị ${filteredProjects.length} / ${portfolio.projects.length} trên trang`
                : `${filteredProjects.length} / ${portfolio.totals.projectCount} dự án`}
            </Badge>
          }
        />

        {portfolio.projects.length > 0 && (
          <div className="project-directory__toolbar">
            <div className="project-directory__filters">
              <SearchInput
                value={query}
                onChangeValue={setQuery}
                placeholder="Lọc dự án theo tên…"
                ariaLabel="Lọc dự án trên bảng tổng quan"
                className="project-search-input"
              />
              <Select
                aria-label="Lọc trạng thái Risk"
                value={freshnessFilter}
                onChange={e => setFreshnessFilter(e.target.value as typeof freshnessFilter)}
                style={{ width: 196 }}
              >
                <option value="all">Mọi trạng thái Risk</option>
                <option value="needs_reassessment">Cần đánh giá lại</option>
                <option value="never_assessed">Chưa đánh giá</option>
                <option value="unscored">Chưa chấm điểm</option>
                <option value="current">Đánh giá phù hợp</option>
              </Select>
              <Select
                aria-label="Sắp xếp dự án"
                value={sortBy}
                onChange={e => setSortBy(e.target.value as typeof sortBy)}
                style={{ width: 185 }}
              >
                <option value="name-asc">Tên A → Z</option>
                <option value="risk-desc">Risk cao → thấp</option>
                <option value="progress-desc">Tiến độ cao → thấp</option>
                <option value="tasks-desc">Số Task nhiều → ít</option>
              </Select>
              {(query.trim() !== '' || freshnessFilter !== 'all' || sortBy !== 'name-asc') && (
                <Button
                  variant="ghost"
                  size="sm"
                  iconLeft="x"
                  onClick={() => {
                    setQuery('')
                    setFreshnessFilter('all')
                    setSortBy('name-asc')
                  }}
                >
                  Xóa lọc
                </Button>
              )}
            </div>
            {isPaginated && (
              <span className="muted" style={{ fontSize: 12 }}>
                Đang lọc trên trang {pages.length}
              </span>
            )}
          </div>
        )}

        {read.loading && (
          <div style={{ padding: '12px 20px' }} role="status">
            <span className="muted">Đang cập nhật danh mục…</span>
          </div>
        )}

        {!portfolio.projects.length ? (
          <CardBody>
            <EmptyState
              icon="folder"
              title={pages.length === 1 ? 'Chưa có dự án trong danh mục' : 'Không có dự án ở trang này'}
              description="Tạo dự án mới trong mục Dự án để bắt đầu lập Sprint và đánh giá Risk."
            />
          </CardBody>
        ) : !filteredProjects.length ? (
          <CardBody>
            <EmptyState
              icon="search"
              title="Không có dự án khớp bộ lọc"
              description="Thử xóa từ khóa hoặc bộ lọc trạng thái Risk."
              action={
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setQuery('')
                    setFreshnessFilter('all')
                    setSortBy('name-asc')
                  }}
                >
                  Xóa bộ lọc
                </Button>
              }
            />
          </CardBody>
        ) : (
          <DataTable ariaLabel="Bảng chỉ số theo dự án" className="portfolio-table" stickyHeader>
            <thead>
              <tr>
                <th scope="col">Dự án</th>
                <th scope="col">Sprint / Task</th>
                <th scope="col">Tiến độ</th>
                <th scope="col">Risk gần nhất</th>
                <th scope="col">Độ mới</th>
                <th scope="col" className="text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {filteredProjects.map(project => {
                const ratioPct =
                  project.completion.ratio === null ? 0 : Math.round(project.completion.ratio * 100)
                return (
                  <tr key={project.id}>
                    <th scope="row">
                      <button
                        type="button"
                        className="portfolio-project-link"
                        onClick={() => onOpenProject(project.id)}
                      >
                        {project.name}
                      </button>
                    </th>
                    <td data-label="Sprint / Task" className="tabular-nums nowrap">
                      {project.sprintCount} Sprint · {project.taskCount} Task
                    </td>
                    <td data-label="Tiến độ">
                      <div className="portfolio-progress-cell">
                        <span className="tabular-nums">{project.completion.text}</span>
                        <ProgressBar
                          value={ratioPct}
                          max={100}
                          label={`Tiến độ ${project.name}`}
                          tone={ratioPct === 100 ? 'success' : 'primary'}
                        />
                      </div>
                    </td>
                    <td data-label="Risk gần nhất">
                      {project.latest ? (
                        <div className="portfolio-risk-cell">
                          {project.latest.assessment.probability !== null ? (
                            <strong className="tabular-nums">{riskScore(project.latest.assessment)}</strong>
                          ) : (
                            <StatusBadge tone="neutral" label={riskScore(project.latest.assessment)} />
                          )}
                          <small className="muted">
                            {formatCalendarDate(project.latest.assessment.assessmentDate)}
                          </small>
                        </div>
                      ) : (
                        <span className="muted">—</span>
                      )}
                    </td>
                    <td data-label="Độ mới">
                      <StatusBadge
                        tone={freshnessTone[project.freshness.status]}
                        label={freshnessLabels[project.freshness.status]}
                      />
                    </td>
                    <td className="text-right nowrap">
                      <div className="action-group" style={{ justifyContent: 'flex-end' }}>
                        <Button
                          variant="quiet"
                          size="sm"
                          iconLeft="pulse"
                          onClick={() => onOpenRisk(project.id)}
                          aria-label={`Mở rủi ro AI của ${project.name}`}
                        >
                          Rủi ro AI
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          iconRight="arrow"
                          onClick={() => onOpenProject(project.id)}
                          aria-label={`Mở dự án ${project.name}`}
                        >
                          Mở
                        </Button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </DataTable>
        )}

        {(pages.length > 1 || portfolio.next) && (
          <div className="pagination">
            <span>Trang {pages.length}</span>
            <div className="pagination__buttons">
              <Button
                variant="secondary"
                size="sm"
                disabled={pages.length <= 1 || read.loading}
                onClick={() => setPages(current => current.slice(0, -1))}
              >
                Trang trước
              </Button>
              <Button
                variant="secondary"
                size="sm"
                disabled={!portfolio.next || read.loading}
                onClick={() => setPages(current => [...current, portfolio.next])}
              >
                Trang sau
              </Button>
            </div>
          </div>
        )}
      </Card>
    </div>
  )
}
