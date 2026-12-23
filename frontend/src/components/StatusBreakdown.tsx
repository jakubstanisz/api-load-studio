import type { MetricsTotals } from '../types/run'
import { formatCount, formatPercent } from '../utils/format'

interface StatusBreakdownProps {
  totals: MetricsTotals
}

interface Outcome {
  label: string
  count: number
  color: string
}

const STATUS_CLASSES: Record<string, { name: string; color: string }> = {
  '1': { name: 'informational', color: 'bg-muted' },
  '2': { name: 'success', color: 'bg-good' },
  '3': { name: 'redirect', color: 'bg-muted' },
  '4': { name: 'client error', color: 'bg-warning' },
  '5': { name: 'server error', color: 'bg-critical' },
}

const TRANSPORT_ERRORS: Record<string, string> = {
  TIMEOUT: 'No response in time',
  CONNECTION: 'Connection failed',
  OTHER: 'Request could not be sent',
}

export function StatusBreakdown({ totals }: StatusBreakdownProps) {
  const outcomes = [...statusOutcomes(totals.statusCounts), ...errorOutcomes(totals.errorCounts)]
  const total = outcomes.reduce((sum, outcome) => sum + outcome.count, 0)

  return (
    <section aria-labelledby="responses" className="panel p-5">
      <h2 id="responses" className="mb-3 font-semibold">
        Responses
      </h2>
      {total === 0 ? (
        <p className="text-sm text-muted">No responses yet.</p>
      ) : (
        <ul className="space-y-3">
          {outcomes.map(({ label, count, color }) => (
            <li key={label} className="grid grid-cols-[11rem_1fr_auto] items-center gap-4 text-sm max-sm:grid-cols-[1fr_auto]">
              <span>{label}</span>
              <span aria-hidden className="h-2 rounded-full bg-raised max-sm:order-last max-sm:col-span-2">
                <span
                  className={`block h-full min-w-1 rounded-full ${color}`}
                  style={{ width: `${(count / total) * 100}%` }}
                />
              </span>
              <span className="numeric text-right">
                {formatCount(count)} <span className="text-muted">({formatPercent(count / total)})</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function statusOutcomes(statusCounts: Record<string, number>): Outcome[] {
  return Object.entries(statusCounts).map(([status, count]) => {
    const statusClass = STATUS_CLASSES[status.charAt(0)]
    return {
      label: statusClass ? `${status} ${statusClass.name}` : status,
      count,
      color: statusClass?.color ?? 'bg-muted',
    }
  })
}

function errorOutcomes(errorCounts: Record<string, number>): Outcome[] {
  return Object.entries(errorCounts).map(([error, count]) => ({
    label: TRANSPORT_ERRORS[error] ?? error,
    count,
    color: 'bg-critical',
  }))
}
