import { Badge, Button, Card, CardBody, CardHeader } from '../components/ui'
import { PageHeading } from '../layout/PageHeading'
import type { MockProjectRiskViewModel } from '../project-risk/mockProjectRisks'

type OperationsOverviewProps = {
  featuredProject: MockProjectRiskViewModel
  projects: readonly MockProjectRiskViewModel[]
  onOpenProjects: () => void
  onOpenRiskOverview: () => void
  onSelectProject: (projectId: string) => void
}

export function OperationsOverview({
  featuredProject,
  projects,
  onOpenProjects,
  onOpenRiskOverview,
  onSelectProject,
}: OperationsOverviewProps) {
  return (
    <section aria-labelledby="operations-title" className="hr-overview-stack">
      <PageHeading
        id="operations-title"
        title="Tổng quan"
        description="Mở danh sách dự án hoặc rà soát luồng đánh giá và đề xuất nhân sự."
      />

      <div className="workspace-grid">
        <Card ariaLabelledBy="operations-projects-title">
          <CardHeader titleId="operations-projects-title" title="Dự án" />
          <CardBody>
            <div style={{ display: 'grid', gap: 14 }}>
              <p className="muted">Quản lý Sprint, công việc và đánh giá rủi ro theo dự án.</p>
              <div className="action-group">
                <Button variant="primary" iconRight="arrow" onClick={onOpenProjects}>
                  Xem danh sách dự án
                </Button>
              </div>
            </div>
          </CardBody>
        </Card>
        <Card ariaLabelledBy="operations-risk-title">
          <CardHeader titleId="operations-risk-title" title="Trung tâm rủi ro" />
          <CardBody>
            <div style={{ display: 'grid', gap: 14 }}>
              <p className="muted">Xem đánh giá, đề xuất nhân sự, mô phỏng và quyết định.</p>
              <div className="action-group">
                <Button variant="secondary" iconRight="arrow" onClick={onOpenRiskOverview}>
                  Mở trung tâm rủi ro
                </Button>
              </div>
            </div>
          </CardBody>
        </Card>
      </div>

      <Card ariaLabelledBy="operations-examples-title">
        <CardHeader
          titleId="operations-examples-title"
          title="Đánh giá mẫu"
          actions={<Badge tone="warning">Dữ liệu demo</Badge>}
        />
        <ul className="workspace-list" style={{ border: 0, borderRadius: 0 }}>
          {[featuredProject, ...projects].map(project => (
            <li className="workspace-row" key={project.id}>
              <strong>{project.name}</strong>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => onSelectProject(project.id)}
                aria-label={`Xem đánh giá của ${project.name}`}
              >
                Xem đánh giá
              </Button>
            </li>
          ))}
        </ul>
      </Card>
    </section>
  )
}
