import type { ComparedMetric, MetricComparison, Run, RunComparison } from '../types/run'
import { describeLoad, formatLatency, formatPercent, formatRate, MISSING_VALUE } from './format'

export type Verdict = 'better' | 'worse' | 'same' | 'unknown'

export interface MetricDefinition {
  key: ComparedMetric
  label: string
  isHigherBetter: boolean
  format: (value: number | null) => string
}

const NOTICEABLE_CHANGE_PERCENT = 1

export const COMPARED_METRICS: MetricDefinition[] = [
  {
    key: 'rps',
    label: 'Requests per second',
    isHigherBetter: true,
    format: (value) => (value === null ? MISSING_VALUE : formatRate(value)),
  },
  { key: 'p50Us', label: 'p50 latency', isHigherBetter: false, format: formatLatency },
  { key: 'p95Us', label: 'p95 latency', isHigherBetter: false, format: formatLatency },
  { key: 'p99Us', label: 'p99 latency', isHigherBetter: false, format: formatLatency },
  { key: 'errorRate', label: 'Failed requests', isHigherBetter: false, format: formatPercent },
]

export function judge({ delta, deltaPercent }: MetricComparison, isHigherBetter: boolean): Verdict {
  if (delta === null) {
    return 'unknown'
  }
  if (delta === 0 || (deltaPercent !== null && Math.abs(deltaPercent) < NOTICEABLE_CHANGE_PERCENT)) {
    return 'same'
  }
  return delta > 0 === isHigherBetter ? 'better' : 'worse'
}

export function describeChange(metric: MetricComparison, { isHigherBetter, format }: MetricDefinition): string {
  const { delta, deltaPercent } = metric
  const verdict = judge(metric, isHigherBetter)
  if (delta === null) {
    return 'Not comparable'
  }
  if (verdict === 'same') {
    return 'About the same'
  }
  const size = deltaPercent === null ? format(Math.abs(delta)) : `${Math.abs(deltaPercent).toFixed(1)}%`
  return `${size} ${delta > 0 ? 'higher' : 'lower'}`
}

export function summarizeComparison(metrics: RunComparison['metrics']): string[] {
  return [
    summarizeThroughput(metrics.rps),
    summarizeMetric('Its p95 latency', metrics.p95Us, formatLatency),
    summarizeMetric('The share of failed requests', metrics.errorRate, formatPercent),
  ].filter((sentence) => sentence !== null)
}

function summarizeThroughput(metric: MetricComparison): string | null {
  const { baseline, candidate, delta, deltaPercent } = metric
  switch (judge(metric, true)) {
    case 'unknown':
      return null
    case 'same':
      return 'The compared run handled about as many requests per second as the baseline.'
    default:
      return deltaPercent === null
        ? `The compared run handled ${formatRate(candidate ?? 0)} requests per second instead of ${formatRate(baseline ?? 0)}.`
        : `The compared run handled ${Math.abs(deltaPercent).toFixed(1)}% ${(delta ?? 0) > 0 ? 'more' : 'fewer'} requests per second than the baseline.`
  }
}

function summarizeMetric(
  subject: string,
  metric: MetricComparison,
  format: (value: number | null) => string,
): string | null {
  switch (judge(metric, false)) {
    case 'unknown':
      return null
    case 'same':
      return `${subject} stayed at about ${format(metric.candidate)}.`
    case 'worse':
      return `${subject} rose from ${format(metric.baseline)} to ${format(metric.candidate)}.`
    case 'better':
      return `${subject} fell from ${format(metric.baseline)} to ${format(metric.candidate)}.`
  }
}

export function hasSameSetup(baseline: Run, candidate: Run): boolean {
  return (
    baseline.profile.targetUrl === candidate.profile.targetUrl &&
    baseline.profile.httpMethod === candidate.profile.httpMethod &&
    describeLoad(baseline.profile) === describeLoad(candidate.profile)
  )
}
