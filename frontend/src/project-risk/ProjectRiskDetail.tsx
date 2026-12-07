import { Button, Card, CardBody, CardHeader, StatusBadge } from '../components/ui'
import { PageHeading } from '../layout/PageHeading'
import type { MockProjectRiskViewModel } from './mockProjectRisks'

type ProjectRiskDetailProps = {
  project: MockProjectRiskViewModel
  onBack: () => void
  onRequestRecommendation: () => void
}

export function ProjectRiskDetail({ project, onBack, onRequestRecommendation }: ProjectRiskDetailProps) {
  const hasAssessment = project.assessmentState === 'available'

  return (
    <section aria-labelledby="risk-detail-title" className="hr-overview-stack">
      <div>
        <Button variant="quiet" size="sm" iconLeft="arrowLeft" onClick={onBack}>
          Trung tâm rủi ro
        </Button>
      </div>
      <PageHeading id="risk-detail-title" title="Chi tiết rủi ro" description={project.name} label="Dữ liệu demo" />

      <div className="detail-sections">
        <Card ariaLabelledBy="assessment-title">
          <CardHeader titleId="assessment-title" title="Đánh giá rủi ro" />
          <CardBody>
            <div className="assessment-result" role="status" style={{ display: 'grid', gap: 10 }}>
              <StatusBadge tone={hasAssessment ? 'warning' : 'neutral'} label={project.assessmentText} />
              <p className="tbd-note">
                {hasAssessment
                  ? 'Thang đo và ngưỡng phân loại vẫn là TBD.'
                  : 'Chưa đủ dữ liệu để kết luận mức rủi ro. Điều kiện đánh giá vẫn là TBD.'}
              </p>
            </div>
          </CardBody>
        </Card>

        <Card ariaLabelledBy="factors-title">
          <CardHeader titleId="factors-title" title="Yếu tố giải thích" />
          <CardBody>
            {hasAssessment ? (
              <ul className="factor-list">
                {project.explanatoryFactors.map(factor => <li key={factor}>{factor}</li>)}
              </ul>
            ) : (
              <p className="empty-copy">Yếu tố giải thích sẽ xuất hiện khi có đánh giá.</p>
            )}
          </CardBody>
        </Card>
      </div>

      <Card ariaLabelledBy="handoff-title">
        <CardBody>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16 }}>
            <div>
              <h2 id="handoff-title" style={{ fontSize: 'var(--text-lg)' }}>Đề xuất nhân sự</h2>
              <p className="muted" style={{ marginTop: 4 }}>
                {hasAssessment
                  ? 'Xem ứng viên được đề xuất cho dự án này.'
                  : 'Bản mẫu vẫn cho phép mở bước này. Điều kiện chuyển bước khi thiếu đánh giá là TBD.'}
              </p>
            </div>
            <Button variant="primary" iconRight="arrow" onClick={onRequestRecommendation}>
              Xem đề xuất nhân sự
            </Button>
          </div>
        </CardBody>
      </Card>
    </section>
  )
}
