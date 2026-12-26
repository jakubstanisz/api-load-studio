import type { MetricsTotals } from '../types/run'
import { formatCount, formatPercent } from '../utils/format'
import { listOutcomes } from '../utils/outcomes'

export function Responses({ totals }: { totals: MetricsTotals }) {
  const outcomes = listOutcomes(totals)
  const total = outcomes.reduce((sum, { count }) => sum + count, 0)

  return (
    <section className="panel min-w-0">
      <h2 className="mb-2">Responses</h2>
      {total === 0 ? (
        <p className="text-muted">No responses yet.</p>
      ) : (
        <ul className="numeric">
          {outcomes.map(({ label, count, isFailure }) => (
            <li key={label} className="border-t border-line py-2.5">
              <div className="flex items-baseline justify-between gap-4">
                <span className={isFailure ? 'font-semibold text-failure' : ''}>{label}</span>
                <span>
                  {formatCount(count)}
                  <span className="ml-3 inline-block w-16 text-right text-muted">{formatPercent(count / total)}</span>
                </span>
              </div>
              <div aria-hidden className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-raised">
                <div
                  className={`h-full min-w-2 origin-left rounded-full motion-safe:animate-grow motion-safe:transition-[width] motion-safe:duration-700 ${isFailure ? 'bg-failure' : 'bg-good'}`}
                  style={{ width: `${(count / total) * 100}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
