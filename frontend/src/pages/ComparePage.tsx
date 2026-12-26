import { Link, useSearchParams } from 'react-router'
import { ComparisonResult } from '../components/ComparisonResult'
import { ErrorMessage } from '../components/ErrorMessage'
import { RunPicker } from '../components/RunPicker'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useRun, useRunComparison, useRuns } from '../hooks/useRuns'

const LISTED_RUNS = 100

export function ComparePage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const baseline = searchParams.get('baseline') ?? undefined
  const candidate = searchParams.get('candidate') ?? undefined
  const runs = useRuns({ page: 0 }, LISTED_RUNS)
  const comparison = useRunComparison(baseline, candidate)
  const comparedRuns = [useRun(baseline), useRun(candidate)]
  useDocumentTitle('Compare runs')
  const finishedRuns = runs.data?.items.filter((run) => run.status !== 'RUNNING') ?? []

  const select = (selection: { baseline?: string; candidate?: string }) => {
    const entries = Object.entries({ baseline, candidate, ...selection }).filter(([, runId]) => runId)
    setSearchParams(Object.fromEntries(entries) as Record<string, string>, { replace: true })
  }

  return (
    <div className="space-y-6">
      <h1>Compare runs</h1>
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
      {runs.isError ? <ErrorMessage error={runs.error} onRetry={() => void runs.refetch()} /> : null}
      {comparison.isLoading ? <p className="text-muted">Comparing runs…</p> : null}
      {comparison.isError ? (
        <ErrorMessage error={comparison.error} onRetry={() => void comparison.refetch()} />
      ) : null}
      {comparison.data ? <ComparisonResult comparison={comparison.data} runs={comparedRuns} /> : null}
      {baseline && candidate ? null : <SelectionHint hasEnoughRuns={!runs.data || finishedRuns.length >= 2} />}
    </div>
  )
}

function SelectionHint({ hasEnoughRuns }: { hasEnoughRuns: boolean }) {
  return hasEnoughRuns ? (
    <p>Choose two runs to see how throughput and latency changed.</p>
  ) : (
    <p>
      You need two finished runs to compare.{' '}
      <Link to="/tests" className="link">
        Run a test
      </Link>
    </p>
  )
}
