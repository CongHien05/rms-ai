import { useState } from 'react'
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  DataTable,
  Drawer,
  EmptyState,
  ErrorState,
  StatusBadge,
} from '../components/ui'
import { formatCalendarDate } from '../layout/formatCalendarDate'
import { featureLabels } from './riskAssessmentResponse.ts'
import {
  RISK_TREND_AXIS_TICKS,
  readRiskItem,
  readRiskPage,
  reasonLabel,
  record,
  riskScore,
  riskTime,
  trendSegments,
  type RiskItem,
} from './riskHistory.ts'
import { useRiskRead } from './useRiskRead.ts'
import './risk-intelligence.css'

type Page = NonNullable<ReturnType<typeof readRiskPage>>
const decimal = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 3 })
const signed = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 3, signDisplay: 'exceptZero' })
const featureEntries = Object.entries(featureLabels)

export function ProjectRiskHistory({
  projectId,
  first,
  revision,
  visible,
}: {
  projectId: string
  first: Page
  revision: number
  visible: boolean
}) {
  const [cursors, setCursors] = useState<(string | null)[]>([null])
  const [detail, setDetail] = useState<string | null>(null)
  const [base, setBase] = useState<RiskItem | null>(null)
  const [target, setTarget] = useState<RiskItem | null>(null)
  const [comparing, setComparing] = useState(false)
  const [retry, setRetry] = useState(0)
  const cursor = cursors.at(-1)
  const path = `/api/projects/${projectId}/risk-assessments`
  const historyRead = useRiskRead(
    visible && cursor ? `${path}?cursor=${encodeURIComponent(cursor)}` : null,
    revision + retry,
  )
  const detailRead = useRiskRead(visible && detail ? `${path}/${detail}` : null, revision + retry)
  const comparisonRead = useRiskRead(
    visible && comparing && base && target && base.id !== target.id
      ? `${path}/comparison?baseId=${base.id}&targetId=${target.id}`
      : null,
    revision + retry,
  )
  const page = cursor ? parsePage(historyRead.result, projectId) : first

  return (
    <div className="risk-history">
      {first.items.length > 0 && <RiskTrend items={first.items} onOpenDetail={id => setDetail(id)} />}

      <Card ariaLabelledBy="risk-history-title">
        <CardHeader
          titleId="risk-history-title"
          title="Lịch sử đánh giá Risk"
          subtitle="Chọn Chi tiết để xem feature & XAI, hoặc Đặt mốc / Đặt đích để so sánh hai lượt."
        />

        {historyRead.loading && (
          <CardBody>
            <p className="muted" role="status">Đang tải trang lịch sử…</p>
          </CardBody>
        )}

        {!historyRead.loading && !page && (
          <CardBody>
            <ErrorState message="Không tải được dữ liệu lịch sử đánh giá." onRetry={() => setRetry(v => v + 1)} />
          </CardBody>
        )}

        {!first.items.length && (
          <CardBody>
            <EmptyState
              icon="history"
              title="Chưa có lượt đánh giá đã lưu"
              description="Các lượt đánh giá sau khi chạy sẽ được lưu tại đây để theo dõi xu hướng và so sánh."
            />
          </CardBody>
        )}

        {page && page.items.length > 0 && (
          <>
            <DataTable ariaLabel="Bảng lịch sử đánh giá" stickyHeader>
              <thead>
                <tr>
                  <th scope="col">Chụp lúc (VN)</th>
                  <th scope="col">Ngày đánh giá</th>
                  <th scope="col">Kết quả</th>
                  <th scope="col" className="text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {page.items.map(item => (
                  <tr key={item.id}>
                    <th scope="row" className="tabular-nums">
                      <time dateTime={item.capturedAt}>{riskTime.format(new Date(item.capturedAt))}</time>
                    </th>
                    <td className="tabular-nums">
                      {formatCalendarDate(item.assessment.assessmentDate)}
                    </td>
                    <td>
                      <StatusBadge
                        tone={item.assessment.status === 'scored' ? 'primary' : 'neutral'}
                        label={riskScore(item.assessment)}
                      />
                    </td>
                    <td className="text-right nowrap">
                      <div className="action-group" style={{ justifyContent: 'flex-end' }}>
                        <Button
                          variant={detail === item.id ? 'secondary' : 'quiet'}
                          size="sm"
                          aria-pressed={detail === item.id}
                          onClick={() => setDetail(item.id)}
                        >
                          Chi tiết
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          aria-pressed={base?.id === item.id}
                          onClick={() => {
                            setBase(item)
                            setComparing(false)
                          }}
                        >
                          Đặt mốc
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          aria-pressed={target?.id === item.id}
                          onClick={() => {
                            setTarget(item)
                            setComparing(false)
                          }}
                        >
                          Đặt đích
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </DataTable>

            {(cursors.length > 1 || page.nextCursor) && (
              <div className="pagination">
                <span>Trang {cursors.length}</span>
                <div className="pagination__buttons">
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={cursors.length === 1 || historyRead.loading}
                    onClick={() => setCursors(current => current.slice(0, -1))}
                  >
                    Trang trước
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={!page.nextCursor || historyRead.loading}
                    onClick={() => setCursors(current => [...current, page.nextCursor])}
                  >
                    Trang sau
                  </Button>
                </div>
              </div>
            )}
          </>
        )}

        {!!first.items.length && (
          <CardBody>
            <div className="risk-compare-bar">
              <div className="action-group">
                <span>
                  <strong>Mốc:</strong> {base ? riskTime.format(new Date(base.capturedAt)) : 'Chưa chọn'}
                </span>
                <span className="muted">·</span>
                <span>
                  <strong>Đích:</strong> {target ? riskTime.format(new Date(target.capturedAt)) : 'Chưa chọn'}
                </span>
              </div>
              <Button
                variant="primary"
                size="sm"
                disabled={!base || !target || base.id === target.id}
                onClick={() => setComparing(true)}
              >
                So sánh hai lượt
              </Button>
            </div>
          </CardBody>
        )}
      </Card>

      <Drawer
        open={!!detail}
        title="Chi tiết lượt đánh giá Risk"
        onClose={() => setDetail(null)}
      >
        {detailRead.loading ? (
          <p className="muted" role="status">Đang tải chi tiết…</p>
        ) : (
          <RiskDetail
            projectId={projectId}
            value={detailRead.result?.status === 'ready' ? detailRead.result.body : null}
            retry={() => setRetry(v => v + 1)}
          />
        )}
      </Drawer>

      {comparing && (
        <Card ariaLabelledBy="risk-comparison-title">
          <CardHeader
            titleId="risk-comparison-title"
            title="So sánh hai lượt đánh giá"
            actions={
              <div className="action-group">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setBase(target)
                    setTarget(base)
                  }}
                >
                  Đảo chiều
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setComparing(false)}>
                  Đóng
                </Button>
              </div>
            }
          />
          <CardBody>
            {comparisonRead.loading ? (
              <p className="muted" role="status">Đang tải so sánh…</p>
            ) : (
              <RiskComparison
                projectId={projectId}
                value={comparisonRead.result?.status === 'ready' ? comparisonRead.result.body : null}
                retry={() => setRetry(v => v + 1)}
              />
            )}
          </CardBody>
        </Card>
      )}
    </div>
  )
}

function parsePage(result: ReturnType<typeof useRiskRead>['result'], projectId: string) {
  return result?.status === 'ready' ? readRiskPage(result.body, projectId) : null
}

function RiskDetail({ value, projectId, retry }: { value: unknown; projectId: string; retry: () => void }) {
  const item = readRiskItem(value, projectId)
  if (!item) return <ErrorState message="Không tải được chi tiết đánh giá." onRetry={retry} />
  const data = record(value)
  const features = record(data?.featureValues)
  const terms = item.assessment.status === 'scored' ? item.assessment.contributions : undefined

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <div className="action-group">
        <StatusBadge
          tone={item.assessment.status === 'scored' ? 'primary' : 'neutral'}
          label={riskScore(item.assessment)}
        />
        <Badge tone="neutral">{item.assessment.modelVersion ?? 'Chưa chấm điểm'}</Badge>
      </div>

      <dl className="risk-meta-grid">
        <div className="risk-meta-item">
          <dt>Chụp lúc (VN)</dt>
          <dd className="tabular-nums">
            <time dateTime={item.capturedAt}>{riskTime.format(new Date(item.capturedAt))}</time>
          </dd>
        </div>
        <div className="risk-meta-item">
          <dt>Hoàn tất (VN)</dt>
          <dd className="tabular-nums">
            <time dateTime={item.completedAt}>{riskTime.format(new Date(item.completedAt))}</time>
          </dd>
        </div>
        <div className="risk-meta-item">
          <dt>Ngày đánh giá</dt>
          <dd>{formatCalendarDate(item.assessment.assessmentDate)}</dd>
        </div>
        <div className="risk-meta-item">
          <dt>Phạm vi cửa sổ</dt>
          <dd>
            D+1–D+7 · {item.assessment.eligibleTaskCount} đủ điều kiện ·{' '}
            {item.assessment.openTasksMissingDeadline} thiếu hạn
          </dd>
        </div>
      </dl>

      {features && (
        <p className="muted">
          {data?.featureProvenance === 'verified_upstream'
            ? 'Feature đã đối chiếu với phản hồi mô hình.'
            : 'Feature tính từ dữ liệu đã gửi mô hình.'}
        </p>
      )}

      <FeatureTable
        title="Feature và đóng góp XAI"
        render={(key, label) => [
          numeric(features?.[key], decimal),
          numeric(terms?.find(term => term.label === label)?.contribution, signed),
        ]}
        columns={['Giá trị', 'Đóng góp (logit)']}
      />
    </div>
  )
}

function RiskComparison({ value, projectId, retry }: { value: unknown; projectId: string; retry: () => void }) {
  const data = record(value)
  const base = readRiskItem(data?.base, projectId)
  const target = readRiskItem(data?.target, projectId)
  if (!base || !target) return <ErrorState message="Không tải được kết quả so sánh." onRetry={retry} />
  const compatibility = record(data?.compatibility)
  const reasons = [
    ...new Set(Object.values(compatibility ?? {}).filter((item): item is string => typeof item === 'string')),
  ]

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <dl className="risk-meta-grid">
        {(
          [
            ['Mốc', base],
            ['Đích', target],
          ] as const
        ).map(([label, item]) => (
          <div className="risk-meta-item" key={label}>
            <dt>
              {label} · {riskTime.format(new Date(item.capturedAt))}
            </dt>
            <dd>
              {riskScore(item.assessment)} · {item.assessment.modelVersion ?? 'Chưa chấm điểm'}
            </dd>
          </div>
        ))}
      </dl>

      <div className="ui-alert ui-alert--info">
        <span>
          <strong>Chênh lệch xác suất:</strong>{' '}
          {typeof data?.probabilityDelta === 'number'
            ? `${signed.format(data.probabilityDelta * 100)} điểm phần trăm`
            : 'Không khả dụng'}
        </span>
      </div>

      {!!reasons.length && (
        <div className="ui-alert ui-alert--warning">
          <span>{reasons.map(reasonLabel).join(' · ')}</span>
        </div>
      )}

      <FeatureTable
        title="Biến động feature"
        render={key => [
          numeric(record(record(data?.base)?.featureValues)?.[key], decimal),
          numeric(record(record(data?.target)?.featureValues)?.[key], decimal),
          numeric(delta(data?.features, key), signed),
          numeric(delta(data?.contributions, key), signed),
        ]}
        columns={['Mốc', 'Đích', 'Δ feature', 'Δ logit']}
      />

      <p className="muted">
        Các chênh lệch mô tả hai snapshot và điểm mô hình. Chúng chưa xác định nguyên nhân của biến động Risk.
      </p>
    </div>
  )
}

function delta(value: unknown, name: string) {
  return Array.isArray(value)
    ? record(value.find(item => record(item)?.featureName === name))?.delta
    : null
}

function numeric(value: unknown, formatter: Intl.NumberFormat) {
  return typeof value === 'number' && Number.isFinite(value) ? formatter.format(value) : '—'
}

function FeatureTable({
  title,
  columns,
  render,
}: {
  title: string
  columns: string[]
  render: (key: string, label: string) => string[]
}) {
  return (
    <DataTable ariaLabel={title} className="risk-feature-table">
      <thead>
        <tr>
          <th scope="col">Feature</th>
          {columns.map(label => (
            <th scope="col" key={label}>
              {label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {featureEntries.map(([key, label]) => (
          <tr key={key}>
            <th scope="row">{label}</th>
            {render(key, label).map((cell, index) => (
              <td data-label={columns[index]} key={columns[index]} className="tabular-nums">
                {cell}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </DataTable>
  )
}

function RiskTrend({ items, onOpenDetail }: { items: RiskItem[]; onOpenDetail?: (id: string) => void }) {
  const [activeId, setActiveId] = useState<string | null>(() => items[0]?.id ?? null)
  const segments = trendSegments(items)
  const chronological = [...items].reverse()
  const times = chronological.map(item => Date.parse(item.capturedAt))
  const duration = times.length > 1 ? times.at(-1)! - times[0] : 0
  const x = (index: number) =>
    52 + 520 * (duration > 0 ? (times[index] - times[0]) / duration : index / Math.max(items.length - 1, 1))
  const y = (score: number) => 155 - score * 135
  const activeItem = chronological.find(i => i.id === activeId) ?? chronological.at(-1) ?? null

  return (
    <Card ariaLabelledBy="risk-trend-title">
      <CardHeader
        titleId="risk-trend-title"
        title="Xu hướng Risk theo các lượt đánh giá"
        subtitle="Tối đa 25 lượt gần nhất. Đường ngắt khi chưa có điểm hoặc không cùng mô hình đã xác minh. Chọn một điểm để xem XAI."
      />
      <CardBody>
        {segments.length ? (
          <>
            <svg
              className="risk-trend"
              viewBox="0 0 600 180"
              role="img"
              aria-label="Xác suất mô hình từ lượt cũ đến lượt mới"
            >
              <defs>
                <linearGradient id="risk-trend-fill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="currentColor" stopOpacity="0.18" />
                  <stop offset="100%" stopColor="currentColor" stopOpacity="0.01" />
                </linearGradient>
              </defs>
              {RISK_TREND_AXIS_TICKS.map(score => (
                <g key={`grid-${score}`}>
                  <line x1="50" x2="580" y1={y(score)} y2={y(score)} />
                  <text x="8" y={y(score) + 4}>
                    {Math.round(score * 100)}%
                  </text>
                </g>
              ))}
              {chronological.map((item, index) =>
                item.assessment.probability === null ? (
                  <line
                    key={`gap-${item.id}`}
                    className="risk-trend-gap"
                    x1={x(index)}
                    x2={x(index)}
                    y1="20"
                    y2="155"
                  />
                ) : null,
              )}
              {segments.map(segment => (
                <g key={`seg-${segment[0].index}`}>
                  {segment.length > 1 && (
                    <polygon
                      className="risk-trend-area"
                      points={`${x(segment[0].index)},155 ${segment.map(p => `${x(p.index)},${y(p.score)}`).join(' ')} ${x(segment.at(-1)!.index)},155`}
                    />
                  )}
                  <polyline points={segment.map(p => `${x(p.index)},${y(p.score)}`).join(' ')} />
                  {segment.map(p => {
                    const pointItem = chronological[p.index]
                    const isSelected = activeItem?.id === pointItem.id
                    return (
                      <circle
                        key={`pt-${p.index}`}
                        cx={x(p.index)}
                        cy={y(p.score)}
                        r={isSelected ? '6.5' : '4.5'}
                        data-active={isSelected || undefined}
                        tabIndex={0}
                        role="button"
                        aria-label={`Điểm ${riskTime.format(new Date(pointItem.capturedAt))}: ${riskScore(pointItem.assessment)}`}
                        onMouseEnter={() => setActiveId(pointItem.id)}
                        onFocus={() => setActiveId(pointItem.id)}
                        onClick={() => {
                          setActiveId(pointItem.id)
                          onOpenDetail?.(pointItem.id)
                        }}
                        onKeyDown={event => {
                          if (event.key === 'Enter' || event.key === ' ') {
                            event.preventDefault()
                            setActiveId(pointItem.id)
                            onOpenDetail?.(pointItem.id)
                          }
                        }}
                      >
                        <title>
                          {riskTime.format(new Date(pointItem.capturedAt))} · {riskScore(pointItem.assessment)}
                        </title>
                      </circle>
                    )
                  })}
                </g>
              ))}
            </svg>
            <div className="risk-trend-dates">
              <time dateTime={chronological[0].capturedAt}>
                {riskTime.format(new Date(chronological[0].capturedAt))}
              </time>
              {chronological.length > 1 && (
                <time dateTime={chronological.at(-1)!.capturedAt}>
                  {riskTime.format(new Date(chronological.at(-1)!.capturedAt))}
                </time>
              )}
            </div>
            {activeItem && (
              <div className="risk-trend-inspector">
                <div className="action-group">
                  <span className="muted">Lượt đang chọn:</span>
                  <strong className="tabular-nums">{riskTime.format(new Date(activeItem.capturedAt))}</strong>
                  <StatusBadge
                    tone={activeItem.assessment.status === 'scored' ? 'primary' : 'neutral'}
                    label={riskScore(activeItem.assessment)}
                  />
                  {activeItem.assessment.modelVersion && (
                    <Badge tone="neutral">{activeItem.assessment.modelVersion}</Badge>
                  )}
                </div>
                {onOpenDetail && (
                  <Button variant="secondary" size="sm" onClick={() => onOpenDetail(activeItem.id)}>
                    Xem chi tiết XAI
                  </Button>
                )}
              </div>
            )}
          </>
        ) : (
          <p className="muted">
            {items.length ? 'Các lượt gần nhất chưa có điểm xác suất.' : 'Chưa có dữ liệu xu hướng.'}
          </p>
        )}
      </CardBody>
    </Card>
  )
}
