import { useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { ErrorMessage } from '../components/ErrorMessage'
import { Pagination } from '../components/Pagination'
import { RunCards } from '../components/RunCards'
import { RunTable } from '../components/RunTable'
import { useMediaQuery } from '../hooks/useMediaQuery'
import { useDeleteRun, useRuns } from '../hooks/useRuns'
import { RUN_STATUSES, type Run, type RunStatus } from '../types/run'

const PAGE_SIZE = 20
const SEARCH_DELAY_MS = 300
const TABLE_FITS = '(min-width: 64rem)'

const STATUS_LABELS: Record<RunStatus, string> = {
  RUNNING: 'Running',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
  FAILED: 'Failed',
}

export function HistoryPage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const status = RUN_STATUSES.find((candidate) => candidate === searchParams.get('status'))
  const search = searchParams.get('search') ?? ''
  const page = Math.max(Number.parseInt(searchParams.get('page') ?? '1', 10) || 1, 1) - 1
  const [searchText, setSearchText] = useState(search)
  const searchTimer = useRef<number>(undefined)
  const [selectedRuns, setSelectedRuns] = useState<Run[]>([])
  const runs = useRuns({ status, search, page }, PAGE_SIZE)
  const deleteRun = useDeleteRun()
  const RunList = useMediaQuery(TABLE_FITS) ? RunTable : RunCards

  const updateParams = (changes: Record<string, string | undefined>) =>
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current)
        next.delete('page')
        Object.entries(changes).forEach(([name, value]) =>
          value ? next.set(name, value) : next.delete(name),
        )
        return next
      },
      { replace: true },
    )

  useEffect(() => () => window.clearTimeout(searchTimer.current), [])

  const changeSearch = (text: string) => {
    setSearchText(text)
    window.clearTimeout(searchTimer.current)
    searchTimer.current = window.setTimeout(() => updateParams({ search: text.trim() }), SEARCH_DELAY_MS)
  }

  const toggle = (runId: string) =>
    setSelectedRuns((current) => {
      const run = runs.data?.items.find((candidate) => candidate.id === runId)
      return current.some((selected) => selected.id === runId)
        ? current.filter((selected) => selected.id !== runId)
        : run
          ? [...current, run]
          : current
    })

  const compareSelected = () => {
    const [baseline, candidate] = selectedRuns.toSorted((a, b) => a.startedAt.localeCompare(b.startedAt))
    void navigate(`/compare?baseline=${baseline!.id}&candidate=${candidate!.id}`)
  }

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">History</h1>
      <div className="flex flex-wrap items-end gap-3">
        <label className="w-full text-sm font-medium sm:w-72">
          Search
          <input
            type="search"
            className="field mt-1 font-normal"
            placeholder="Test name or URL"
            maxLength={200}
            value={searchText}
            onChange={(event) => changeSearch(event.target.value)}
          />
        </label>
        <label className="w-full text-sm font-medium sm:w-44">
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
        <button
          type="button"
          className="btn btn-primary max-sm:w-full sm:ml-auto"
          disabled={selectedRuns.length !== 2}
          onClick={compareSelected}
        >
          Compare selected ({selectedRuns.length}/2)
        </button>
      </div>
      {deleteRun.isError && <ErrorMessage error={deleteRun.error} />}
      {runs.isPending && <p className="text-muted">Loading runs…</p>}
      {runs.isError && <ErrorMessage error={runs.error} onRetry={() => void runs.refetch()} />}
      {runs.data?.items.length === 0 && (
        <p className="panel p-5 text-muted">
          {status || search
            ? 'No runs match these filters. Change the search text or status.'
            : 'No runs yet. Start one from New test and it will appear here.'}
        </p>
      )}
      {runs.data && runs.data.items.length > 0 && (
        <>
          <RunList
            runs={runs.data.items}
            selectedIds={selectedRuns.map((run) => run.id)}
            isDeleting={deleteRun.isPending}
            onToggle={toggle}
            onDelete={(runId) => {
              setSelectedRuns((current) => current.filter((run) => run.id !== runId))
              deleteRun.mutate(runId)
            }}
          />
          <Pagination
            page={page}
            totalPages={runs.data.totalPages}
            totalItems={runs.data.totalItems}
            onChange={(next) => updateParams({ page: String(next + 1) })}
          />
        </>
      )}
    </div>
  )
}
