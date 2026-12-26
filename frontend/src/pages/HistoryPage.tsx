import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { ErrorMessage } from '../components/ErrorMessage'
import { Pagination } from '../components/Pagination'
import { RunList } from '../components/RunList'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useRuns } from '../hooks/useRuns'
import { RUN_STATUSES, type Run, type RunStatus } from '../types/run'

const PAGE_SIZE = 20
const SEARCH_DELAY_MS = 300

const STATUS_LABELS: Record<RunStatus, string> = {
  RUNNING: 'Running',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
  FAILED: 'Failed',
}

export function HistoryPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const status = RUN_STATUSES.find((candidate) => candidate === searchParams.get('status'))
  const search = searchParams.get('search') ?? ''
  const page = Math.max(Number.parseInt(searchParams.get('page') ?? '1', 10) || 1, 1) - 1
  const [selectedRuns, setSelectedRuns] = useState<Run[]>([])
  const [resetCount, setResetCount] = useState(0)
  const runs = useRuns({ status, search, page }, PAGE_SIZE)
  const isFiltered = Boolean(status || search)
  const hasNoRuns = runs.data?.totalItems === 0 && !isFiltered
  useDocumentTitle('History')

  const updateParams = (changes: Record<string, string | undefined>) =>
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current)
        next.delete('page')
        Object.entries(changes).forEach(([name, value]) => (value ? next.set(name, value) : next.delete(name)))
        return next
      },
      { replace: true },
    )

  const toggle = (run: Run) =>
    setSelectedRuns((current) =>
      current.some(({ id }) => id === run.id) ? current.filter(({ id }) => id !== run.id) : [...current, run],
    )

  if (hasNoRuns) {
    return (
      <div className="space-y-8">
        <h1>History</h1>
        <p>
          Nothing has been measured yet.{' '}
          <Link to="/" className="link">
            Run a test
          </Link>
        </p>
      </div>
    )
  }
  return (
    <div className="space-y-6">
      <h1>History</h1>
      <div className="flex flex-wrap items-end gap-x-4 gap-y-3">
        <SearchField key={resetCount} value={search} onSearch={(text) => updateParams({ search: text })} />
        <label className="w-full font-semibold sm:w-44">
          Status
          <select
            className="field mt-1 font-normal"
            value={status ?? ''}
            onChange={(event) => updateParams({ status: event.target.value })}
          >
            <option value="">All</option>
            {RUN_STATUSES.map((value) => (
              <option key={value} value={value}>
                {STATUS_LABELS[value]}
              </option>
            ))}
          </select>
        </label>
        <CompareSelection selectedRuns={selectedRuns} />
      </div>
      {runs.isPending ? <p className="text-muted">Loading runs…</p> : null}
      {runs.isError ? <ErrorMessage error={runs.error} onRetry={() => void runs.refetch()} /> : null}
      {runs.data?.items.length === 0 ? (
        <p>
          No runs match these filters.{' '}
          <Link to="/history" className="link" onClick={() => setResetCount((count) => count + 1)}>
            Show all runs
          </Link>
        </p>
      ) : null}
      {runs.data && runs.data.items.length > 0 ? (
        <>
          <div className="panel">
            <RunList runs={runs.data.items} selectedIds={selectedRuns.map(({ id }) => id)} onToggle={toggle} />
          </div>
          <Pagination
            page={page}
            totalPages={runs.data.totalPages}
            totalItems={runs.data.totalItems}
            onChange={(next) => updateParams({ page: String(next + 1) })}
          />
        </>
      ) : null}
    </div>
  )
}

function SearchField({ value, onSearch }: { value: string; onSearch: (text: string) => void }) {
  const [text, setText] = useState(value)
  const timer = useRef<number>(undefined)

  useEffect(() => () => window.clearTimeout(timer.current), [])

  const change = (next: string) => {
    setText(next)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => onSearch(next.trim()), SEARCH_DELAY_MS)
  }

  return (
    <label className="w-full font-semibold sm:w-72">
      Search
      <input
        type="search"
        className="field mt-1 font-normal"
        placeholder="Test name or URL"
        maxLength={200}
        value={text}
        onChange={(event) => change(event.target.value)}
      />
    </label>
  )
}

function CompareSelection({ selectedRuns }: { selectedRuns: Run[] }) {
  const [older, newer] = selectedRuns.toSorted((a, b) => a.startedAt.localeCompare(b.startedAt))

  return older && newer ? (
    <Link to={`/compare?baseline=${older.id}&candidate=${newer.id}`} className="btn btn-primary sm:ml-auto">
      Compare selected runs
    </Link>
  ) : (
    <p role="status" className="flex min-h-10.5 items-center text-muted sm:ml-auto">
      {older ? 'Select one more run to compare.' : 'Select two runs to compare them.'}
    </p>
  )
}
