import type { MetricsSample, RunDetails } from '../types/run'
import { toFullSeconds } from '../utils/chart'
import { formatLatency, formatLatencyTick, formatRate } from '../utils/format'
import { LazyStripChart } from './LazyStripChart'
import type { ChartSeries } from './StripChart'

const THROUGHPUT: ChartSeries[] = [{ name: 'Requests per second', color: 'var(--color-ink)' }]

const LATENCY: ChartSeries[] = [
  { name: 'p50', color: 'var(--color-p50)' },
  { name: 'p95', color: 'var(--color-p95)' },
  { name: 'p99', color: 'var(--color-p99)' },
]

export function RunTimeline({ run, samples }: RunDetails) {
  const fullSeconds = toFullSeconds(samples)
  const createRows = (selectValues: (sample: MetricsSample) => (number | null)[]) =>
    fullSeconds.map((sample) => ({ seconds: sample.elapsedMs / 1_000, values: selectValues(sample) }))

  return (
    <LazyStripChart
      label="Throughput and latency in each second"
      expectedSeconds={run.status === 'RUNNING' ? (run.profile.durationSeconds ?? undefined) : undefined}
      tracks={[
        {
          title: 'Requests per second',
          rows: createRows((sample) => [sample.rps]),
          series: THROUGHPUT,
          formatValue: formatRate,
          formatAxis: formatRate,
        },
        {
          title: 'Latency',
          rows: createRows((sample) => [sample.p50Us, sample.p95Us, sample.p99Us]),
          series: LATENCY,
          isTall: true,
          formatValue: formatLatency,
          formatAxis: formatLatencyTick,
        },
      ]}
    />
  )
}
