import { useState } from 'react'
import { Button, Card, CardBody, CardHeader, StatusBadge } from '../components/ui'
import { PageHeading } from '../layout/PageHeading'
import type { MockProjectRiskViewModel } from '../project-risk/mockProjectRisks'
import type { MockRecommendationCandidatePresentation } from './mockResourceRecommendations'
import { WhatIfSimulationPanels } from './WhatIfSimulationPanels'

type DecisionStatus = 'undecided' | 'accepted' | 'rejected'

type WhatIfSimulationViewProps = {
  project: MockProjectRiskViewModel
  candidate: MockRecommendationCandidatePresentation
  onBack: () => void
  onShowDecision: () => void
}

export function WhatIfSimulationView({ project, candidate, onBack, onShowDecision }: WhatIfSimulationViewProps) {
  const [hasResult, setHasResult] = useState(false)
  const [decisionStatus, setDecisionStatus] = useState<DecisionStatus>('undecided')
  const hasDecision = decisionStatus !== 'undecided'

  function handleRunSimulation() {
    setHasResult(true)
    onShowDecision()
  }

  return (
    <section aria-labelledby="what-if-title" className="hr-overview-stack">
      <div>
        <Button variant="quiet" size="sm" iconLeft="arrowLeft" onClick={onBack}>
          Đề xuất nhân sự
        </Button>
      </div>
      <PageHeading
        id="what-if-title"
        title={hasResult ? 'Quyết định' : 'Mô phỏng'}
        description={project.name}
        label="Dữ liệu demo"
      />

      <WhatIfSimulationPanels
        scenario={
          <div style={{ display: 'grid', gap: 10 }}>
            <p><strong>{candidate.displayLabel}</strong></p>
            <p className="muted">{candidate.explanation}</p>
            <p className="tbd-note">Cấu trúc phân bổ của phương án vẫn là TBD.</p>
            {!hasResult && (
              <div>
                <Button variant="primary" iconLeft="play" onClick={handleRunSimulation}>
                  Hiển thị kết quả demo
                </Button>
              </div>
            )}
          </div>
        }
        impact={
          hasResult ? (
            <div style={{ display: 'grid', gap: 12 }}>
              <div className="impact-layout">
                <div>
                  <h3>Đánh giá hiện tại</h3>
                  <p className="muted">{project.assessmentText}</p>
                </div>
                <div>
                  <h3>Đánh giá sau mô phỏng</h3>
                  <p className="muted">Chỉ báo tác động vẫn là TBD.</p>
                </div>
              </div>
              <p className="tbd-note">Mô phỏng chỉ hiển thị trạng thái minh họa. Phân bổ thật chưa thay đổi.</p>
            </div>
          ) : (
            <p className="empty-copy">Hiển thị kết quả demo để xem phần so sánh và mở bước quyết định.</p>
          )
        }
      />

      {hasResult && (
        <Card ariaLabelledBy="decision-title">
          <CardHeader titleId="decision-title" title="Quyết định của PM" />
          <CardBody>
            <div style={{ display: 'grid', gap: 12 }}>
              <p className="muted">Lựa chọn chỉ hiển thị trong phiên minh họa. Dữ liệu dự án và phân bổ thật giữ nguyên.</p>
              {!hasDecision ? (
                <div className="action-group decision-actions">
                  <Button variant="primary" onClick={() => setDecisionStatus('accepted')}>
                    Minh họa chấp nhận
                  </Button>
                  <Button variant="secondary" onClick={() => setDecisionStatus('rejected')}>
                    Minh họa từ chối
                  </Button>
                </div>
              ) : (
                <div role="status">
                  <StatusBadge
                    tone={decisionStatus === 'accepted' ? 'success' : 'neutral'}
                    label={
                      decisionStatus === 'accepted'
                        ? 'Lựa chọn minh họa trong phiên này: Chấp nhận'
                        : 'Lựa chọn minh họa trong phiên này: Từ chối'
                    }
                  />
                </div>
              )}
            </div>
          </CardBody>
        </Card>
      )}
    </section>
  )
}
