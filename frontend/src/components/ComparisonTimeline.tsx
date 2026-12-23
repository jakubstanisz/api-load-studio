import { lazy, Suspense } from 'react'
import { useRun } from '../hooks/useRuns'
import { ErrorMessage } from './ErrorMessage'

const ComparisonCharts = lazy(() =>
  import('./ComparisonCharts').then(({ ComparisonCharts }) => ({ default: ComparisonCharts })),
)

interface ComparisonTimelineProps {
  baselineId: string
  candidateId: string
}

export function ComparisonTimeline({ baselineId, candidateId }: ComparisonTimelineProps) {
  const baseline = useRun(baselineId)
  const candidate = useRun(candidateId)
  const failed = [baseline, candidate].find((details) => details.isError)
  const placeholder = <div className="panel h-78 p-5 text-sm text-muted">Loading charts…</div>

  if (failed?.error) {
    return <ErrorMessage error={failed.error} onRetry={() => void failed.refetch()} />
  }
  if (!baseline.data || !candidate.data) {
    return placeholder
  }
  return (
    <Suspense fallback={placeholder}>
      <ComparisonCharts baseline={baseline.data} candidate={candidate.data} />
    </Suspense>
  )
}
