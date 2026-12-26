import type { UseQueryResult } from '@tanstack/react-query'
import type { RunComparison, RunDetails } from '../types/run'
import { hasSameSetup, summarizeComparison } from '../utils/comparison'
import { ComparedRuns, ComparisonTable } from './ComparisonTable'
import { ComparisonTimeline } from './ComparisonTimeline'
import { LatencySpread } from './LatencySpread'

interface ComparisonResultProps {
  comparison: RunComparison
  runs: UseQueryResult<RunDetails>[]
}

export function ComparisonResult({ comparison, runs }: ComparisonResultProps) {
  const { baseline, candidate, metrics } = comparison
  const [headline, ...details] = summarizeComparison(metrics)

  return (
    <div className="space-y-6">
      <div className="numeric max-w-3xl space-y-3">
        <p className="text-2xl leading-snug font-semibold text-pretty sm:text-[1.75rem]">{headline}</p>
        {details.length > 0 ? <p className="text-lg">{details.join(' ')}</p> : null}
      </div>
      {hasSameSetup(baseline, candidate) ? null : (
        <p role="note" className="notice">
          These runs used a different target or load, so part of the change may come from the setup.
        </p>
      )}
      <ComparisonTable metrics={metrics} />
      <ComparisonTimeline runs={runs} />
      <LatencySpread
        runs={[
          { title: 'Baseline', totals: baseline.totals },
          { title: 'Compared run', totals: candidate.totals },
        ]}
      />
      <ComparedRuns baseline={baseline} candidate={candidate} />
    </div>
  )
}
