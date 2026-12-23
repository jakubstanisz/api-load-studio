import type { RunDetails } from '../types/run'
import { KpiCards } from './KpiCards'
import { RunCharts } from './RunCharts'
import { StatusBreakdown } from './StatusBreakdown'

export function RunResults({ run, samples }: RunDetails) {
  return (
    <div className="space-y-4">
      <KpiCards totals={run.totals} />
      <RunCharts samples={samples} />
      <StatusBreakdown totals={run.totals} />
    </div>
  )
}
