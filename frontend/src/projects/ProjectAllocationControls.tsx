import { useLayoutEffect, useState } from 'react'
import { Button, ConfirmDialog, StatusBadge } from '../components/ui'
import { displayExactHours } from '../layout/exactHours'
import { AllocationRequest, type Allocation, type ApplyState } from './allocationRequest'

type Props = {
  projectId: string
  decisionId: string
  applied: boolean
  onApplied: (allocation: Allocation) => void
  onStateChanged?: (state: ApplyState) => void
}

export function ProjectAllocationControls({
  projectId,
  decisionId,
  applied,
  onApplied,
  onStateChanged,
}: Props) {
  const [request] = useState(() => new AllocationRequest(projectId, decisionId))
  const [state, setState] = useState<ApplyState>({ status: 'available' })
  const [confirmOpen, setConfirmOpen] = useState(false)
  useLayoutEffect(() => () => request.invalidate(), [request])

  function run(method: 'POST' | 'GET') {
    setConfirmOpen(false)
    void request.run(method, next => {
      setState(next)
      onStateChanged?.(next)
      if (next.status === 'applied') onApplied(next.allocation)
    })
  }

  if (state.status === 'applied') {
    return (
      <div role="status" className="action-group" style={{ overflowWrap: 'anywhere' }}>
        <StatusBadge tone="success" label={`Đã áp dụng ${displayExactHours(state.allocation.hoursExact)} giờ`} />
      </div>
    )
  }

  if (applied) {
    return <StatusBadge tone="success" label="Đã áp dụng" />
  }

  return (
    <div className="action-group">
      {state.status === 'available' && (
        <Button variant="primary" size="sm" iconLeft="check" onClick={() => setConfirmOpen(true)}>
          Áp dụng phân bổ
        </Button>
      )}
      {state.status === 'pending' && (
        <span className="muted" role="status">
          Đang xử lý phân bổ…
        </span>
      )}
      {'message' in state && (
        <span className="muted" role="status">
          {state.message}
        </span>
      )}
      {(state.status === 'unconfirmed' || state.status === 'not_observed') && (
        <Button variant="secondary" size="sm" onClick={() => run('GET')}>
          Đối chiếu phân bổ
        </Button>
      )}
      {(state.status === 'retryable' || state.status === 'not_observed') && (
        <Button variant="secondary" size="sm" onClick={() => run('POST')}>
          Thử lại phân bổ
        </Button>
      )}

      <ConfirmDialog
        open={confirmOpen}
        title="Xác nhận áp dụng phân bổ thật"
        description={
          <>
            <p>
              Thao tác <strong>Áp dụng phân bổ</strong> sẽ ghi trực tiếp giờ phân bổ vào quỹ giờ của tuần đã chọn.
            </p>
            <p className="muted">
              Hành động này sử dụng đúng phương án đã được ACCEPT trước đó và kiểm tra lại quỹ giờ thực tế phía server.
            </p>
          </>
        }
        confirmLabel="Xác nhận áp dụng"
        cancelLabel="Hủy"
        onConfirm={() => run('POST')}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  )
}
