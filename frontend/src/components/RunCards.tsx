import { Link } from 'react-router'
import { describeLoad, errorRate, formatDateTime, formatLatency, formatPercent, formatRate } from '../utils/format'
import { RunActions, RunSelector, type RunListProps } from './RunListControls'
import { RunStatusBadge } from './RunStatusBadge'

export function RunCards({ runs, selectedIds, isDeleting, onToggle, onDelete }: RunListProps) {
  return (
    <ul aria-label="Runs" className="grid gap-3 md:grid-cols-2">
      {runs.map((run) => {
        const { profile, totals } = run
        const metrics = [
          { label: 'Requests/s', value: formatRate(totals.rps) },
          { label: 'p95', value: formatLatency(totals.p95Us) },
          { label: 'Failed', value: formatPercent(errorRate(totals)) },
        ]
        return (
          <li key={run.id} className="panel flex min-w-0 flex-col gap-4 p-4">
            <div className="flex items-start gap-3">
              <span className="flex h-6 items-center">
                <RunSelector run={run} selectedIds={selectedIds} onToggle={onToggle} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-3">
                  <Link to={`/runs/${run.id}`} className="truncate font-semibold hover:underline">
                    {run.name}
                  </Link>
                  <span className="shrink-0 text-sm">
                    <RunStatusBadge status={run.status} />
                  </span>
                </div>
                <p className="truncate text-sm text-muted">
                  {profile.httpMethod} {profile.targetUrl}
                </p>
                <p className="text-sm text-muted">{describeLoad(profile)}</p>
                <p className="numeric text-sm text-muted">{formatDateTime(run.startedAt)}</p>
              </div>
            </div>
            <dl className="grid grid-cols-3 gap-3">
              {metrics.map(({ label, value }) => (
                <div key={label}>
                  <dt className="text-sm text-muted">{label}</dt>
                  <dd className="numeric text-xl font-semibold">{value}</dd>
                </div>
              ))}
            </dl>
            <RunActions run={run} isDeleting={isDeleting} onDelete={onDelete} />
          </li>
        )
      })}
    </ul>
  )
}
