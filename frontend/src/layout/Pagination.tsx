import { Button } from '../components/ui'

type Props = {
  label: string
  page: number
  pageCount: number
  setPage: (page: number) => void
}

export function Pagination({ label, page, pageCount, setPage }: Props) {
  if (pageCount < 2) return null

  return (
    <nav className="pagination" aria-label={label}>
      <span aria-live="polite">Trang {page} / {pageCount}</span>
      <div className="pagination__buttons">
        <Button
          variant="secondary"
          size="sm"
          disabled={page === 1}
          onClick={() => setPage(page - 1)}
        >
          Trang trước
        </Button>
        <Button
          variant="secondary"
          size="sm"
          disabled={page === pageCount}
          onClick={() => setPage(page + 1)}
        >
          Trang sau
        </Button>
      </div>
    </nav>
  )
}
