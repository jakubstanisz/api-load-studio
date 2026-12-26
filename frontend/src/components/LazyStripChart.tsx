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
  return <p className="h-128 bg-paper p-4 text-muted max-sm:-mx-4">Loading the chart…</p>
}
