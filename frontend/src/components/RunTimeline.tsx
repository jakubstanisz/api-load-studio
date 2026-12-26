import type { MetricsSample, RunDetails } from '../types/run'
import { toFullSeconds } from '../utils/chart'
import { formatCount, formatLatency, formatLatencyTick, formatRate } from '../utils/format'
import { LazyStripChart } from './LazyStripChart'
import type { ChartSeries } from './StripChart'

const THROUGHPUT: ChartSeries[] = [{ name: 'Requests per second', color: 'var(--color-throughput)', shape: 'area' }]

const FAILURES: ChartSeries[] = [{ name: 'Failed requests', color: 'var(--color-failure)', shape: 'bar' }]

const LATENCY: ChartSeries[] = [
  { name: 'p50', color: 'var(--color-p50)', shape: 'band' },
  { name: 'p95', color: 'var(--color-p95)', shape: 'band' },
  { name: 'p99', color: 'var(--color-p99)', shape: 'band' },
]

export function RunTimeline({ run, samples }: RunDetails) {
  const fullSeconds = toFullSeconds(samples)
  const createRows = (selectValues: (sample: MetricsSample) => (number | null)[]) =>
    fullSeconds.map((sample) => ({ seconds: sample.elapsedMs / 1_000, values: selectValues(sample) }))

  return (
    <LazyStripChart
      label="Throughput, latency and failures in each second"
      isLive={run.status === 'RUNNING'}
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
          height: 'tall',
          formatValue: formatLatency,
          formatAxis: formatLatencyTick,
        },
        ...(run.totals.errorCount > 0
          ? [
              {
                title: 'Failed requests in each second',
                rows: createRows((sample) => [sample.errorCount]),
                series: FAILURES,
                height: 'short' as const,
                formatValue: formatCount,
                formatAxis: formatCount,
              },
            ]
          : []),
      ]}
    />
  )
}
