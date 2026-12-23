import type { MetricComparison } from '../types/run'
import { formatDelta, formatDeltaPercent, judge, type MetricDefinition, type Verdict } from '../utils/comparison'

const VERDICTS: Record<Verdict, { label: string; className: string }> = {
  better: { label: 'Better', className: 'text-good' },
  worse: { label: 'Worse', className: 'text-critical' },
  same: { label: 'About the same', className: 'text-muted' },
  unknown: { label: 'Not comparable', className: 'text-muted' },
}

interface MetricChangeProps {
  metric: MetricComparison
  definition: MetricDefinition
}

export function MetricChange({ metric, definition: { isHigherBetter, format } }: MetricChangeProps) {
  const verdict = VERDICTS[judge(metric, isHigherBetter)]
  return (
    <>
      <span className="text-xl font-semibold">{formatDeltaPercent(metric.deltaPercent)}</span>
      <span className="ml-2 text-sm text-muted">{formatDelta(metric.delta, format)}</span>
      <span className={`block text-sm ${verdict.className}`}>{verdict.label}</span>
    </>
  )
}
