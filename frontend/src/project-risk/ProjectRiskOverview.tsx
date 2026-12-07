import { Button, Card, CardHeader, StatusBadge } from '../components/ui'
import { PageHeading } from '../layout/PageHeading'
import type { MockProjectRiskViewModel } from './mockProjectRisks'

type ProjectRiskOverviewProps = {
  projects: readonly MockProjectRiskViewModel[]
  onSelectProject: (projectId: string) => void
}

export function ProjectRiskOverview({ projects, onSelectProject }: ProjectRiskOverviewProps) {
  return (
    <section aria-labelledby="risk-overview-title" className="hr-overview-stack">
      <PageHeading
        id="risk-overview-title"
        title="Trung tâm rủi ro"
        description="Chọn một dự án mẫu để xem đánh giá và các yếu tố liên quan."
        label="Dữ liệu demo"
      />

      <Card>
        <CardHeader title="Danh sách dự án mẫu" />
        <ul className="risk-register" style={{ border: 0, borderRadius: 0 }}>
          {projects.map(project => (
            <li className="risk-row" key={project.id}>
              <h2 style={{ fontSize: 'var(--text-base)' }}>{project.name}</h2>
              <div className="risk-row__assessment">
                <StatusBadge
                  tone={project.assessmentState === 'available' ? 'warning' : 'neutral'}
                  label={project.assessmentText}
                />
              </div>
              <Button
                variant="secondary"
                size="sm"
                iconRight="arrow"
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
