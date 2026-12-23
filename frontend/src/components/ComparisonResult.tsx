import { useMediaQuery } from '../hooks/useMediaQuery'
import type { Run, RunComparison } from '../types/run'
import { describeLoad } from '../utils/format'
import { ComparisonCards } from './ComparisonCards'
import { ComparisonTable } from './ComparisonTable'
import { ComparisonTimeline } from './ComparisonTimeline'
import { LatencyRuler } from './LatencyRuler'

const TABLE_FITS = '(min-width: 48rem)'

export function ComparisonResult(comparison: RunComparison) {
  const { baseline, candidate } = comparison
  const MetricComparison = useMediaQuery(TABLE_FITS) ? ComparisonTable : ComparisonCards

  return (
    <div className="space-y-4">
      {!hasSameLoad(baseline, candidate) && (
        <p role="note" className="rounded-md border border-warning/50 bg-warning/10 px-4 py-3 text-sm">
          These runs used a different target or load, so part of the change may come from the setup.
        </p>
      )}
      <MetricComparison {...comparison} />
      <ComparisonTimeline baselineId={baseline.id} candidateId={candidate.id} />
      <LatencySpread baseline={baseline} candidate={candidate} />
    </div>
  )
}

function LatencySpread({ baseline, candidate }: Pick<RunComparison, 'baseline' | 'candidate'>) {
  const bounds = [baseline, candidate]
    .flatMap(({ totals }) => [totals.minUs, totals.maxUs])
    .filter((value) => value !== null)
  if (bounds.length < 4) {
    return null
  }
  const domain: [number, number] = [Math.min(...bounds), Math.max(...bounds)]
  return (
    <section aria-labelledby="spread" className="panel space-y-4 p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h2 id="spread" className="font-semibold">Latency spread</h2>
        <p className="flex gap-4 text-sm text-muted">
          {[['p50', 'bg-p50'], ['p95', 'bg-p95'], ['p99', 'bg-p99']].map(([name, color]) => (
            <span key={name} className="flex items-center gap-1.5">
              <span aria-hidden className={`h-3.5 w-1.5 rounded-full ${color}`} />
              {name}
            </span>
          ))}
        </p>
      </div>
      {[
        { title: 'Baseline', run: baseline },
        { title: 'Compared run', run: candidate },
      ].map(({ title, run }) => (
        <div key={title}>
          <p className="mb-1 text-sm text-muted">{title}</p>
          <LatencyRuler latencies={run.totals} domain={domain} label={`${title} latency`} />
        </div>
      ))}
    </section>
  )
}

function hasSameLoad(baseline: Run, candidate: Run): boolean {
  return (
    baseline.profile.targetUrl === candidate.profile.targetUrl &&
    baseline.profile.httpMethod === candidate.profile.httpMethod &&
    describeLoad(baseline.profile) === describeLoad(candidate.profile)
  )
}
