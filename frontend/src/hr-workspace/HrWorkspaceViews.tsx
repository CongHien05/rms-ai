import { useState } from 'react'
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  EmptyState,
  KpiCard,
  SearchInput,
  Skeleton,
} from '../components/ui'
import { PageHeading } from '../layout/PageHeading'
import { Pagination } from '../layout/Pagination'
import { usePagination } from '../layout/usePagination'
import { matchesVietnameseText } from '../layout/matchesVietnameseText'
import { decodeResourcePlanningSummary } from '../employees/resource-planning-summary'
import { HrReadStatus } from './HrReadStatus'
import { useHrData } from './useHrData'
import { CreateResourceForm } from './HrMaintenanceForms'

export function HrOverview({
  onOpenEmployees,
  onOpenSkills,
}: {
  onOpenEmployees: () => void
  onOpenSkills: () => void
}) {
  const summary = useHrData('/api/employees/availability/summary', decodeResourcePlanningSummary)
  const skills = useHrData<{ id: string; name: string }[]>('/api/skills')
  const currentWeek = summary.state.status === 'ready' ? summary.state.data.weeks[0] : null
  const employeeCount = currentWeek
    ? currentWeek.countsByStatus.AVAILABLE +
      currentWeek.countsByStatus.EXHAUSTED +
      currentWeek.countsByStatus.MISSING +
      currentWeek.countsByStatus.OVER_ALLOCATED
    : null

  return (
    <section aria-labelledby="hr-overview-title" className="hr-overview-stack">
      <PageHeading
        id="hr-overview-title"
        title="Tổng quan nguồn lực"
        description="Theo dõi năng lực nhân sự 4 tuần kế hoạch, khai báo giờ trống và danh mục kỹ năng."
        actions={
          <div className="action-group">
            <Button variant="secondary" iconLeft="skill" onClick={onOpenSkills}>
              Danh mục kỹ năng
            </Button>
            <Button variant="primary" iconLeft="users" onClick={onOpenEmployees}>
              Hoạch định nhân sự
            </Button>
          </div>
        }
      />

      {summary.state.status === 'loading' ? (
        <div className="portfolio-kpi-row">
          {[1, 2, 3, 4].map(item => (
            <div className="ui-kpi" key={item}>
              <Skeleton height={14} width="60%" />
              <Skeleton height={28} width="40%" />
            </div>
          ))}
        </div>
      ) : (
        <div className="portfolio-kpi-row">
          <KpiCard
            label="Tổng nhân sự"
            value={employeeCount ?? '—'}
            meta="Trong hệ thống nguồn lực"
            icon="users"
            tone="primary"
          />
          <KpiCard
            label="Giờ khai báo tuần này"
            value={currentWeek ? `${currentWeek.declaredHours.replace('.', ',')} giờ` : '—'}
            meta={
              currentWeek
                ? `Đã phân bổ ${currentWeek.allocatedHours.replace('.', ',')} giờ`
                : undefined
            }
            icon="clock"
            tone="info"
          />
          <KpiCard
            label="Thiếu khai báo tuần này"
            value={currentWeek ? currentWeek.countsByStatus.MISSING : '—'}
            meta={
              currentWeek
                ? `Tỷ lệ dùng: ${currentWeek.utilizationPercent ? `${currentWeek.utilizationPercent.replace('.', ',')}%` : '—'}`
                : undefined
            }
            icon="alert"
            tone={currentWeek && currentWeek.countsByStatus.MISSING > 0 ? 'warning' : 'success'}
          />
          <KpiCard
            label="Kỹ năng hệ thống"
            value={skills.state.status === 'ready' ? skills.state.data.length : '—'}
            meta="Dùng cho đề xuất & tối ưu PM"
            icon="skill"
            tone="neutral"
          />
        </div>
      )}

      <div className="workspace-grid">
        <Card ariaLabelledBy="hr-people-title">
          <CardHeader titleId="hr-people-title" title="Nhân sự & Kế hoạch 4 tuần" />
          <CardBody>
            <div style={{ display: 'grid', gap: 14 }}>
              <p className="muted">
                Xem ma trận 4 tuần kế hoạch, tạo hồ sơ nhân sự, gắn kỹ năng và cập nhật quỹ giờ exact theo từng tuần.
              </p>
              <div>
                <Button variant="primary" iconRight="arrow" onClick={onOpenEmployees}>
                  Mở hoạch định nhân sự
                </Button>
              </div>
            </div>
          </CardBody>
        </Card>

        <Card ariaLabelledBy="hr-skill-directory-title">
          <CardHeader titleId="hr-skill-directory-title" title="Danh mục kỹ năng" />
          <CardBody>
            <div style={{ display: 'grid', gap: 14 }}>
              <p className="muted">
                Tra cứu và bổ sung kỹ năng chuẩn dùng chung giữa HR, DEV và công cụ lập phương án của PM.
              </p>
              <div>
                <Button variant="secondary" iconRight="arrow" onClick={onOpenSkills}>
                  Mở danh mục kỹ năng
                </Button>
              </div>
            </div>
          </CardBody>
        </Card>
      </div>
    </section>
  )
}

export function HrSkillsView() {
  const { state, retry } = useHrData<{ id: string; name: string }[]>('/api/skills')
  const [query, setQuery] = useState('')
  const [saved, setSaved] = useState(false)

  const allSkills = state.status === 'ready' ? state.data : []
  const filtered = allSkills.filter(skill => matchesVietnameseText(skill.name, query))
  const { items, page, pageCount, setPage } = usePagination(filtered, 24)

  return (
    <section aria-labelledby="hr-skills-title" className="hr-overview-stack">
      <PageHeading
        id="hr-skills-title"
        title="Danh mục kỹ năng"
        description="Quản lý danh sách kỹ năng dùng để gắn cho nhân sự và tìm kiếm ứng viên cho dự án."
        actions={
          <div className="action-group">
            <Button variant="secondary" iconLeft="reload" onClick={retry}>
              Tải lại
            </Button>
            <CreateResourceForm
              resource="skill"
              reload={retry}
              onSaved={() => {
                setSaved(true)
                retry()
              }}
            />
          </div>
        }
      />

      {saved && (
        <div className="ui-alert ui-alert--success" role="status">
          <span>Đã thêm kỹ năng mới vào danh mục.</span>
        </div>
      )}

      {state.status === 'loading' && <HrReadStatus status="loading" message="Đang tải danh mục kỹ năng…" />}
      {state.status === 'error' && (
        <HrReadStatus status="error" message="Không tải được dữ liệu kỹ năng." retry={retry} />
      )}

      {state.status === 'ready' && (
        allSkills.length === 0 ? (
          <EmptyState
            icon="skill"
            title="Chưa có kỹ năng nào"
            description="Thêm kỹ năng đầu tiên để bắt đầu gắn cho nhân sự."
          />
        ) : (
          <Card>
            <div className="project-directory__toolbar">
              <SearchInput
                value={query}
                onChangeValue={val => {
                  setQuery(val)
                  setPage(1)
                }}
                placeholder="Tìm kiếm kỹ năng…"
                ariaLabel="Tìm kiếm kỹ năng"
                className="project-search-input"
              />
              <div className="action-group">
                <Badge tone="neutral">{filtered.length} / {allSkills.length} kỹ năng</Badge>
              </div>
            </div>

            <CardBody>
              {items.length === 0 ? (
                <EmptyState
                  icon="search"
                  title="Không tìm thấy kỹ năng phù hợp"
                  action={
                    <Button variant="secondary" size="sm" onClick={() => setQuery('')}>
                      Xóa tìm kiếm
                    </Button>
                  }
                />
              ) : (
                <div className="skills-grid">
                  {items.map(skill => (
                    <div key={skill.id} className="skill-card">
                      <Badge tone="primary" icon="skill">
                        {skill.name}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardBody>

            <Pagination label="Phân trang kỹ năng" page={page} pageCount={pageCount} setPage={setPage} />
          </Card>
        )
      )}
    </section>
  )
}
