interface PaginationProps {
  page: number
  totalPages: number
  totalItems: number
  onChange: (page: number) => void
}

export function Pagination({ page, totalPages, totalItems, onChange }: PaginationProps) {
  if (totalPages <= 1) {
    return null
  }
  return (
    <nav aria-label="Pages" className="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-4">
      <p className="numeric text-muted">
        Page {page + 1} of {totalPages}, {totalItems} runs
      </p>
      <div className="flex gap-2">
        <button type="button" className="btn btn-secondary" disabled={page === 0} onClick={() => onChange(page - 1)}>
          Previous
        </button>
        <button
          type="button"
          className="btn btn-secondary"
          disabled={page + 1 >= totalPages}
          onClick={() => onChange(page + 1)}
        >
          Next
        </button>
      </div>
    </nav>
  )
}
