import { useLayoutEffect, useState } from 'react'
import { Button, StatusBadge } from '../components/ui'
import { DecisionRequest, type DecisionRecord, type DecisionState } from './decisionRequest'
import type { DecisionEvidence } from './simulationRun'

type Props = {
  projectId: string
  evidence: DecisionEvidence
  onDecisionSaved: (record: DecisionRecord) => void
  onShowHistory: () => void
}

export function ProjectDecisionControls({ projectId, evidence, onDecisionSaved, onShowHistory }: Props) {
  const [request] = useState(() => new DecisionRequest(projectId, evidence))
  const [state, setState] = useState<DecisionState>({ status: 'idle' })
  useLayoutEffect(() => () => request.invalidate(), [request])

  function publish(next: DecisionState) {
    setState(next)
    if (next.status === 'saved') onDecisionSaved(next.record)
  }

  return (
    <div className="workflow-decision-box">
      <div className="action-group" style={{ justifyContent: 'space-between' }}>
        <h3>Quyết định của PM</h3>
        <span className="muted">Bước riêng biệt với Apply</span>
      </div>

      {(state.status === 'idle' || state.status === 'pending') && (
        <div className="action-group">
          <Button
            variant="primary"
            iconLeft="check"
            loading={state.status === 'pending'}
            onClick={() => void request.execute('ACCEPT', publish)}
          >
            Chấp nhận (ACCEPT)
          </Button>
          <Button
            variant="danger"
            iconLeft="x"
            disabled={state.status === 'pending'}
            onClick={() => void request.execute('REJECT', publish)}
          >
            Từ chối (REJECT)
          </Button>
        </div>
      )}

      {state.status === 'saved' && (
        <div role="status" className="action-group">
          <StatusBadge
            tone={state.record.decision === 'ACCEPT' ? 'success' : 'neutral'}
            label={
              state.record.decision === 'ACCEPT'
                ? 'Đã lưu quyết định chấp nhận (ACCEPT).'
                : 'Đã lưu quyết định từ chối (REJECT).'
            }
          />
        </div>
      )}

      {'message' in state && (
        <p className="field-error" role="alert">
          {state.message}
        </p>
      )}

      {state.status === 'error' && (
        <Button variant="secondary" size="sm" onClick={() => void request.retry(publish)}>
          Thử lại quyết định
        </Button>
      )}

      {state.status === 'conflict' && (
        <Button variant="secondary" size="sm" onClick={onShowHistory}>
          Xem lịch sử quyết định
        </Button>
      )}
    </div>
  )
}
