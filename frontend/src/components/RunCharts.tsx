import type { MetricsSample } from '../types/run'
import { toFullSeconds } from '../utils/chart'
import { formatLatency, formatLatencyTick, formatRate } from '../utils/format'
import { MetricChart, type ChartSeries } from './MetricChart'

const THROUGHPUT: ChartSeries[] = [{ name: 'Requests per second', color: 'var(--color-throughput)' }]

const LATENCY: ChartSeries[] = [
  { name: 'p50', color: 'var(--color-p50)' },
  { name: 'p95', color: 'var(--color-p95)' },
  { name: 'p99', color: 'var(--color-p99)' },
]

export function RunCharts({ samples }: { samples: MetricsSample[] }) {
  const fullSeconds = toFullSeconds(samples)
  const createRows = (selectValues: (sample: MetricsSample) => (number | null)[]) =>
    fullSeconds.map((sample) => ({ seconds: sample.elapsedMs / 1_000, values: selectValues(sample) }))

  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <MetricChart
        title="Requests per second"
        rows={createRows((sample) => [sample.rps])}
        series={THROUGHPUT}
        formatValue={formatRate}
        formatAxis={formatRate}
      />
      <MetricChart
        title="Latency in each second"
        rows={createRows((sample) => [sample.p50Us, sample.p95Us, sample.p99Us])}
        series={LATENCY}
        formatValue={formatLatency}
        formatAxis={formatLatencyTick}
      />
    </div>
  )
}
