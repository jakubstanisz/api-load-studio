import { useSearchParams } from 'react-router'
import { ComparisonResult } from '../components/ComparisonResult'
import { ErrorMessage } from '../components/ErrorMessage'
import { RunPicker } from '../components/RunPicker'
import { useRunComparison, useRuns } from '../hooks/useRuns'

const LISTED_RUNS = 100

export function ComparePage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const baseline = searchParams.get('baseline') ?? undefined
  const candidate = searchParams.get('candidate') ?? undefined
  const runs = useRuns({ page: 0 }, LISTED_RUNS)
  const comparison = useRunComparison(baseline, candidate)
  const finishedRuns = runs.data?.items.filter((run) => run.status !== 'RUNNING') ?? []

  const select = (selection: { baseline?: string; candidate?: string }) => {
    const entries = Object.entries({ baseline, candidate, ...selection }).filter(([, runId]) => runId)
    setSearchParams(Object.fromEntries(entries) as Record<string, string>, { replace: true })
  }

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Compare runs</h1>
      <div className="flex flex-wrap items-end gap-3">
        <RunPicker
          label="Baseline"
          runs={finishedRuns}
          value={baseline}
          excludedId={candidate}
          onChange={(runId) => select({ baseline: runId })}
        />
        <button
          type="button"
          className="btn btn-secondary"
          disabled={!baseline || !candidate}
          onClick={() => select({ baseline: candidate, candidate: baseline })}
        >
          Swap
        </button>
        <RunPicker
          label="Compared run"
          runs={finishedRuns}
          value={candidate}
          excludedId={baseline}
          onChange={(runId) => select({ candidate: runId })}
        />
      </div>
      {runs.isError && <ErrorMessage error={runs.error} onRetry={() => void runs.refetch()} />}
      {comparison.isLoading && <p className="text-muted">Comparing runs…</p>}
      {comparison.isError && (
        <ErrorMessage error={comparison.error} onRetry={() => void comparison.refetch()} />
      )}
      {comparison.data && <ComparisonResult {...comparison.data} />}
      {(!baseline || !candidate) && (
        <p className="panel p-5 text-muted">
          {runs.data && finishedRuns.length < 2
            ? 'You need two finished runs to compare. Start them from New test.'
            : 'Choose two runs to see how throughput and latency changed.'}
        </p>
      )}
    </div>
  )
}
