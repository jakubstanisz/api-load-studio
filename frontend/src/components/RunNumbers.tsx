import type { MetricsTotals } from '../types/run'
import { errorRate, formatCount, formatPercent, formatRate } from '../utils/format'

export function RunNumbers({ totals }: { totals: MetricsTotals }) {
  const { rps, requestCount, errorCount, abortedCount } = totals

  return (
    <dl className="panel numeric grid grid-cols-2 content-start gap-x-6 gap-y-4">
      <div className="col-span-2">
        <dt>Requests per second</dt>
        <dd className="text-5xl leading-tight font-semibold">{formatRate(rps)}</dd>
      </div>
      <div>
        <dt>Requests</dt>
        <dd className="text-2xl leading-tight font-semibold">{formatCount(requestCount)}</dd>
        {abortedCount > 0 ? <dd className="text-muted">{formatCount(abortedCount)} more interrupted</dd> : null}
      </div>
      <div>
        <dt>Failed</dt>
        <dd className={`text-2xl leading-tight font-semibold ${errorCount > 0 ? 'text-failure' : ''}`}>
          {formatPercent(errorRate(totals))}
        </dd>
        <dd className="text-muted">
          {formatCount(errorCount)} of {formatCount(requestCount)}
        </dd>
      </div>
    </dl>
  )
}
