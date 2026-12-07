import { Badge, Button, Card, CardBody, CardHeader, EmptyState } from '../components/ui'
import { PageHeading } from '../layout/PageHeading'
import { Pagination } from '../layout/Pagination'
import { usePagination } from '../layout/usePagination'
import type { MockProjectRiskViewModel } from '../project-risk/mockProjectRisks'
import type {
  MockRecommendationCandidatePresentation,
  MockResourceRecommendationPresentation,
} from './mockResourceRecommendations'

type ResourceRecommendationViewProps = {
  project: MockProjectRiskViewModel
  recommendation: MockResourceRecommendationPresentation
  onBack: () => void
  onTryCandidate: (candidateId: string) => void
}

const pageSize = 6

export function ResourceRecommendationView({
  project,
  recommendation,
  onBack,
  onTryCandidate,
}: ResourceRecommendationViewProps) {
  return (
    <section aria-labelledby="recommendation-title" className="hr-overview-stack">
      <div>
        <Button variant="quiet" size="sm" iconLeft="arrowLeft" onClick={onBack}>
          Chi tiết rủi ro
        </Button>
      </div>
      <PageHeading id="recommendation-title" title="Đề xuất nhân sự" description={project.name} label="Dữ liệu demo" />

      {recommendation.state === 'available' ? (
        <RecommendationList candidates={recommendation.candidates} onTryCandidate={onTryCandidate} />
      ) : (
        <Card>
          <CardBody>
            <EmptyState
              icon="users"
              title="Không có ứng viên phù hợp"
              description="Tiêu chí phù hợp và bước tiếp theo vẫn là TBD."
            />
          </CardBody>
        </Card>
      )}
    </section>
  )
}

function RecommendationList({ candidates, onTryCandidate }: {
  candidates: readonly MockRecommendationCandidatePresentation[]
  onTryCandidate: (candidateId: string) => void
}) {
  const { items, page, pageCount, setPage } = usePagination(candidates, pageSize)

  return (
    <Card ariaLabelledBy="candidate-list-title">
      <CardHeader
        titleId="candidate-list-title"
        title="Ứng viên theo thứ hạng"
        actions={<Badge tone="neutral">Quy tắc xếp hạng vẫn là TBD</Badge>}
      />
      <ol className="data-list" start={(page - 1) * pageSize + 1} style={{ margin: 0, padding: 0, listStyle: 'none' }}>
        {items.map((candidate, index) => (
          <li className="recommendation-row" key={candidate.id}>
            <Badge tone="primary" aria-label={`Hạng ${(page - 1) * pageSize + index + 1}`}>
              #{(page - 1) * pageSize + index + 1}
            </Badge>
            <div>
              <h3 style={{ fontSize: 'var(--text-base)' }}>{candidate.displayLabel}</h3>
              <p className="recommendation-explanation muted">{candidate.explanation}</p>
            </div>
            <Button
              variant="secondary"
              size="sm"
              iconRight="arrow"
              onClick={() => onTryCandidate(candidate.id)}
              aria-label={`Mở mô phỏng cho ${candidate.displayLabel}`}
            >
              Mở mô phỏng
            </Button>
          </li>
        ))}
      </ol>
      <Pagination label="Phân trang ứng viên" page={page} pageCount={pageCount} setPage={setPage} />
    </Card>
  )
}
