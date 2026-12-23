import { lazy, Suspense } from 'react'
import type { RunDetails } from '../types/run'
import { KpiCards } from './KpiCards'
import { StatusBreakdown } from './StatusBreakdown'

const RunCharts = lazy(() => import('./RunCharts').then(({ RunCharts }) => ({ default: RunCharts })))

export function RunResults({ run, samples }: RunDetails) {
  return (
    <div className="space-y-4">
      <KpiCards totals={run.totals} />
      <Suspense fallback={<div className="panel h-78 p-5 text-sm text-muted">Loading charts…</div>}>
        <RunCharts samples={samples} />
      </Suspense>
      <StatusBreakdown totals={run.totals} />
    </div>
  )
}
