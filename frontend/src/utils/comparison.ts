import type { ComparedMetric, MetricComparison } from '../types/run'
import { formatLatency, formatPercent, formatRate, MISSING_VALUE } from './format'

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

export function formatDelta(delta: number | null, format: (value: number | null) => string): string {
  if (delta === null) {
    return MISSING_VALUE
  }
  const sign = delta > 0 ? '+' : delta < 0 ? '−' : ''
  return `${sign}${format(Math.abs(delta))}`
}

export function formatDeltaPercent(deltaPercent: number | null): string {
  return formatDelta(deltaPercent, (value) => `${(value ?? 0).toFixed(1)}%`)
}
