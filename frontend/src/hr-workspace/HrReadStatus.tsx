import { Card, CardBody, EmptyState, ErrorState, Skeleton } from '../components/ui'

type ReadStatusProps =
  | { status: 'loading' | 'empty'; message: string }
  | { status: 'error'; message: string; retry: () => void }

export function HrReadStatus(props: ReadStatusProps) {
  if (props.status === 'loading') {
    return (
      <Card>
        <CardBody>
          <div className="ui-skeleton-grid" role="status" aria-label={props.message}>
            <Skeleton height={20} width="32%" />
            <Skeleton height={68} />
          </div>
        </CardBody>
      </Card>
    )
  }

  if (props.status === 'error') {
    return <ErrorState message={props.message} onRetry={props.retry} />
  }

  return <EmptyState title={props.message} />
}
