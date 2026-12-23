import type { MetricsSample } from '../types/run'
import { formatLatency, formatRate } from '../utils/format'
import { MetricChart, type ChartSeries } from './MetricChart'

const THROUGHPUT: ChartSeries[] = [
  { name: 'Requests per second', color: 'var(--color-throughput)', value: (sample) => sample.rps },
]

const LATENCY: ChartSeries[] = [
  { name: 'p50', color: 'var(--color-p50)', value: (sample) => sample.p50Us },
  { name: 'p95', color: 'var(--color-p95)', value: (sample) => sample.p95Us },
  { name: 'p99', color: 'var(--color-p99)', value: (sample) => sample.p99Us },
]

export function RunCharts({ samples }: { samples: MetricsSample[] }) {
  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <MetricChart
        title="Requests per second"
        samples={samples}
        series={THROUGHPUT}
        formatValue={formatRate}
        formatAxis={formatRate}
      />
      <MetricChart
        title="Latency in each second"
        samples={samples}
        series={LATENCY}
        formatValue={formatLatency}
        formatAxis={(micros) => `${formatRate(micros / 1_000)} ms`}
      />
    </div>
  )
}
