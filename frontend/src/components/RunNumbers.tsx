import type { MetricsTotals } from '../types/run'
import { errorRate, formatCount, formatPercent, formatRate, MISSING_VALUE } from '../utils/format'
import { AnimatedNumber } from './AnimatedNumber'

export function RunNumbers({ totals }: { totals: MetricsTotals }) {
  const { rps, requestCount, errorCount, abortedCount } = totals
  const failedShare = errorRate(totals)

  return (
    <dl className="panel numeric grid grid-cols-2 content-start sm:max-xl:grid-cols-3 gap-x-6 gap-y-4">
      <div className="col-span-2 sm:max-xl:col-span-1">
        <dt>Requests per second</dt>
        <dd className="text-5xl leading-tight sm:max-xl:text-4xl font-semibold"><AnimatedNumber value={rps} format={formatRate} /></dd>
      </div>
      <div>
        <dt>Requests</dt>
        <dd className="text-2xl leading-tight font-semibold">
          <AnimatedNumber value={requestCount} format={formatCount} />
        </dd>
        {abortedCount > 0 ? <dd className="text-muted">{formatCount(abortedCount)} more interrupted</dd> : null}
      </div>
      <div>
        <dt>Failed</dt>
        <dd className={`text-2xl leading-tight font-semibold ${errorCount > 0 ? 'text-failure' : ''}`}>
          {failedShare === null ? MISSING_VALUE : <AnimatedNumber value={failedShare} format={formatPercent} />}
        </dd>
        <dd className="text-muted">
          {formatCount(errorCount)} of {formatCount(requestCount)}
        </dd>
      </div>
    </dl>
  )
}
