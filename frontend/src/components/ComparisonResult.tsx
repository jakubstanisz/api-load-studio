import { Link } from 'react-router'
import type { Run, RunComparison } from '../types/run'
import { COMPARED_METRICS, formatDelta, formatDeltaPercent, judge, type Verdict } from '../utils/comparison'
import { describeLoad, formatDateTime } from '../utils/format'
import { ComparisonTimeline } from './ComparisonTimeline'
import { LatencyRuler } from './LatencyRuler'
import { RunStatusBadge } from './RunStatusBadge'

const VERDICTS: Record<Verdict, { label: string; className: string }> = {
  better: { label: 'Better', className: 'text-good' },
  worse: { label: 'Worse', className: 'text-critical' },
  same: { label: 'About the same', className: 'text-muted' },
  unknown: { label: 'Not comparable', className: 'text-muted' },
}

export function ComparisonResult({ baseline, candidate, metrics }: RunComparison) {
  return (
    <div className="space-y-4">
      {!hasSameLoad(baseline, candidate) && (
        <p role="note" className="rounded-md border border-warning/50 bg-warning/10 px-4 py-3 text-sm">
          These runs used a different target or load, so part of the change may come from the setup.
        </p>
      )}
      <div className="panel relative overflow-x-auto">
        <table className="w-full min-w-[44rem] text-left">
          <thead className="border-b border-line align-top text-sm">
            <tr>
              <th scope="col" className="px-5 py-4 font-medium text-muted">Metric</th>
              <th scope="col" className="px-3 py-4 font-normal">
                <RunSummary title="Baseline" run={baseline} />
              </th>
              <th scope="col" className="px-3 py-4 font-normal">
                <RunSummary title="Compared run" run={candidate} />
              </th>
              <th scope="col" className="px-5 py-4 font-medium text-muted">Change</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {COMPARED_METRICS.map(({ key, label, isHigherBetter, format }) => {
              const metric = metrics[key]
              const verdict = VERDICTS[judge(metric, isHigherBetter)]
              return (
                <tr key={key}>
                  <th scope="row" className="px-5 py-3 text-sm font-medium">{label}</th>
                  <td className="numeric px-3 py-3 text-xl">{format(metric.baseline)}</td>
                  <td className="numeric px-3 py-3 text-xl">{format(metric.candidate)}</td>
                  <td className="numeric px-5 py-3">
                    <span className="text-xl font-semibold">{formatDeltaPercent(metric.deltaPercent)}</span>
                    <span className="ml-2 text-sm text-muted">{formatDelta(metric.delta, format)}</span>
                    <span className={`block text-sm ${verdict.className}`}>{verdict.label}</span>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <ComparisonTimeline baselineId={baseline.id} candidateId={candidate.id} />
      <LatencySpread baseline={baseline} candidate={candidate} />
    </div>
  )
}

function RunSummary({ title, run }: { title: string; run: Run }) {
  return (
    <>
      <span className="block text-muted">{title}</span>
      <Link to={`/runs/${run.id}`} className="font-semibold hover:underline">
        {run.name}
      </Link>
      <span className="block text-muted">{formatDateTime(run.startedAt)}</span>
      <span className="block text-muted">{describeLoad(run.profile)}</span>
      <RunStatusBadge status={run.status} />
    </>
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
