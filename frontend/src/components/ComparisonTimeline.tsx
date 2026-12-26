import type { UseQueryResult } from '@tanstack/react-query'
import type { MetricsSample, RunDetails } from '../types/run'
import { toFullSeconds } from '../utils/chart'
import { formatLatency, formatLatencyTick, formatRate } from '../utils/format'
import { ErrorMessage } from './ErrorMessage'
import { ChartPlaceholder, LazyStripChart } from './LazyStripChart'
import type { ChartRow, ChartSeries } from './StripChart'

const SERIES: ChartSeries[] = [
  { name: 'Baseline', color: 'var(--color-baseline)', isDashed: true },
  { name: 'Compared run', color: 'var(--color-compared)', shape: 'area' },
]

export function ComparisonTimeline({ runs }: { runs: UseQueryResult<RunDetails>[] }) {
  const failed = runs.find(({ isError }) => isError)
  if (failed?.error) {
    return <ErrorMessage error={failed.error} onRetry={() => void failed.refetch()} />
  }
  const details = runs.flatMap(({ data }) => data ?? [])
  if (details.length < runs.length) {
    return <ChartPlaceholder />
  }
  const timelines = details.map(({ samples }) => toFullSeconds(samples))
  if (timelines.some((samples) => samples.length === 0)) {
    return <p className="text-muted">One of these runs has no values for each second to draw.</p>
  }
  const longest = timelines.reduce((longer, samples) => (samples.length > longer.length ? samples : longer))
  const createRows = (selectValue: (sample: MetricsSample) => number | null): ChartRow[] =>
    longest.map(({ elapsedMs }, index) => ({
      seconds: elapsedMs / 1_000,
      values: timelines.map((samples) => (samples[index] ? selectValue(samples[index]) : null)),
    }))

  return (
    <LazyStripChart
      label="Both runs in each second"
      tracks={[
        {
          title: 'Requests per second',
          rows: createRows((sample) => sample.rps),
          series: SERIES,
          formatValue: formatRate,
          formatAxis: formatRate,
        },
        {
          title: 'p95 latency',
          rows: createRows((sample) => sample.p95Us),
          series: SERIES,
          height: 'tall',
          formatValue: formatLatency,
          formatAxis: formatLatencyTick,
        },
      ]}
    />
  )
}
