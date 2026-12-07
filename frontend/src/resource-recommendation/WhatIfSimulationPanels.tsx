import { useId, type ReactNode } from 'react'
import { Card, CardBody, CardHeader } from '../components/ui'

export function WhatIfSimulationPanels({ scenario, impact }: { scenario: ReactNode; impact: ReactNode }) {
  const scenarioTitle = useId()
  const impactTitle = useId()
  return (
    <div className="simulation-grid">
      <Card ariaLabelledBy={scenarioTitle}>
        <CardHeader titleId={scenarioTitle} title="Phương án" />
        <CardBody>{scenario}</CardBody>
      </Card>
      <Card ariaLabelledBy={impactTitle}>
        <CardHeader titleId={impactTitle} title="Kết quả mô phỏng" />
        <CardBody>
          <div aria-live="polite">{impact}</div>
        </CardBody>
      </Card>
    </div>
  )
}
