import { lazy, Suspense, type ComponentProps } from 'react'

const chartModule = import('./StripChart')
const StripChart = lazy(() => chartModule.then((module) => ({ default: module.StripChart })))

export function LazyStripChart(props: ComponentProps<typeof StripChart>) {
  return (
    <Suspense fallback={<ChartPlaceholder />}>
      <StripChart {...props} />
    </Suspense>
  )
}

export function ChartPlaceholder() {
  return <p className="panel h-128 text-muted">Loading the chart…</p>
}
