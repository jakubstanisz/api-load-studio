import type { MetricsSample, RunDetails } from '../types/run'
import { toFullSeconds } from '../utils/chart'
import { formatLatency, formatLatencyTick, formatRate } from '../utils/format'
import { MetricChart, type ChartRow, type ChartSeries } from './MetricChart'

const SERIES: ChartSeries[] = [
  { name: 'Baseline', color: 'var(--color-baseline)', isDashed: true },
  { name: 'Compared run', color: 'var(--color-candidate)' },
]

interface ComparisonChartsProps {
  baseline: RunDetails
  candidate: RunDetails
}

export function ComparisonCharts({ baseline, candidate }: ComparisonChartsProps) {
  const runs = [toFullSeconds(baseline.samples), toFullSeconds(candidate.samples)]
  if (runs.some((samples) => samples.length === 0)) {
    return <p className="panel p-5 text-muted">One of these runs has no values for each second to draw.</p>
  }
  const longest = runs.reduce((longer, samples) => (samples.length > longer.length ? samples : longer))
  const createRows = (selectValue: (sample: MetricsSample) => number | null): ChartRow[] =>
    longest.map(({ elapsedMs }, index) => ({
      seconds: elapsedMs / 1_000,
      values: runs.map((samples) => (samples[index] ? selectValue(samples[index]) : null)),
    }))

  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <MetricChart
        title="Requests per second"
        rows={createRows((sample) => sample.rps)}
        series={SERIES}
        formatValue={formatRate}
        formatAxis={formatRate}
      />
      <MetricChart
        title="p95 latency in each second"
        rows={createRows((sample) => sample.p95Us)}
        series={SERIES}
        formatValue={formatLatency}
        formatAxis={formatLatencyTick}
      />
    </div>
  )
}
