import type { Run } from '../types/run'
import { errorRate, formatCount, formatLatency, formatPercent, formatRate } from '../utils/format'

export function RunSummary({ run }: { run: Run }) {
  const { totals } = run
  const { requestCount, errorCount, abortedCount, p50Us, p99Us } = totals

  if (requestCount === 0) {
    return (
      <p className="text-2xl leading-snug">
        {run.status === 'RUNNING' ? 'Waiting for the first responses…' : 'No request finished during this run.'}
      </p>
    )
  }
  return (
    <div className="numeric max-w-3xl space-y-3">
      <p className="text-2xl leading-snug text-pretty sm:text-[1.75rem]">
        <strong className="font-bold">{formatRate(totals.rps)} requests per second.</strong>
        {p50Us !== null && p99Us !== null ? (
          <>
            {' '}
            Half of the responses took <strong className="font-bold">{formatLatency(p50Us)}</strong> or less, and 1 in
            100 took longer than <strong className="font-bold">{formatLatency(p99Us)}</strong>.
          </>
        ) : null}
      </p>
      <p className="text-lg">
        {errorCount === 0 ? (
          `All ${formatCount(requestCount)} requests succeeded.`
        ) : (
          <>
            <span className="font-semibold text-failure">
              {formatCount(errorCount)} of {formatCount(requestCount)} requests failed
            </span>{' '}
            ({formatPercent(errorRate(totals))}).
          </>
        )}
        {abortedCount > 0
          ? ` ${formatCount(abortedCount)} more ${abortedCount === 1 ? 'was' : 'were'} interrupted when the run stopped.`
          : null}
      </p>
    </div>
  )
}
