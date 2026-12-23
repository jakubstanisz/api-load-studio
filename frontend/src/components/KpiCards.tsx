import type { MetricsTotals } from '../types/run'
import { formatCount, formatLatency, formatPercent, formatRate } from '../utils/format'
import { LatencyRuler } from './LatencyRuler'

interface KpiCardsProps {
  totals: MetricsTotals
}

export function KpiCards({ totals }: KpiCardsProps) {
  const errorRate = totals.requestCount === 0 ? null : totals.errorCount / totals.requestCount

  return (
    <div className="grid gap-4 xl:grid-cols-[2fr_3fr]">
      <dl className="panel grid grid-cols-2 gap-x-4 gap-y-5 p-5 sm:grid-cols-3 xl:grid-cols-2">
        <Kpi label="Requests per second" value={formatRate(totals.rps)} large />
        <Kpi label="Requests" value={formatCount(totals.requestCount)} large />
        <Kpi
          label="Failed"
          value={formatPercent(errorRate)}
          note={`${formatCount(totals.errorCount)} of ${formatCount(totals.requestCount)}`}
        />
        <Kpi label="Aborted at stop" value={formatCount(totals.abortedCount)} />
      </dl>
      <div className="panel flex flex-col justify-between gap-5 p-5">
        <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <Kpi label="p50 latency" value={formatLatency(totals.p50Us)} marker="bg-p50" />
          <Kpi label="p95 latency" value={formatLatency(totals.p95Us)} marker="bg-p95" />
          <Kpi label="p99 latency" value={formatLatency(totals.p99Us)} marker="bg-p99" />
          <Kpi label="Slowest" value={formatLatency(totals.maxUs)} />
        </dl>
        <LatencyRuler latencies={totals} />
      </div>
    </div>
  )
}

interface KpiProps {
  label: string
  value: string
  note?: string
  marker?: string
  large?: boolean
}

function Kpi({ label, value, note, marker, large = false }: KpiProps) {
  return (
    <div>
      <dt className="flex items-center gap-2 text-sm text-muted">
        {marker && <span aria-hidden className={`h-3.5 w-1.5 rounded-full ${marker}`} />}
        {label}
      </dt>
      <dd className={`numeric mt-0.5 font-semibold ${large ? 'text-4xl' : 'text-2xl'}`}>{value}</dd>
      {note && <dd className="numeric text-sm text-muted">{note}</dd>}
    </div>
  )
}
