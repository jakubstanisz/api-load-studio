import { Link } from 'react-router'
import { describeLoad, errorRate, formatDateTime, formatLatency, formatPercent, formatRate } from '../utils/format'
import { RunActions, RunSelector, type RunListProps } from './RunListControls'
import { RunStatusBadge } from './RunStatusBadge'

export function RunTable({ runs, selectedIds, isDeleting, onToggle, onDelete }: RunListProps) {
  return (
    <div className="panel relative overflow-x-auto">
      <table className="w-full min-w-[64rem] text-left text-sm">
        <thead className="border-b border-line text-muted">
          <tr>
            <th scope="col" className="w-10 py-3 pl-5">
              <span className="sr-only">Compare</span>
            </th>
            <th scope="col" className="px-3 py-3 font-medium">Test</th>
            <th scope="col" className="px-3 py-3 font-medium">Status</th>
            <th scope="col" className="px-3 py-3 font-medium">Started</th>
            <th scope="col" className="px-3 py-3 text-right font-medium">Requests/s</th>
            <th scope="col" className="px-3 py-3 text-right font-medium">p50</th>
            <th scope="col" className="px-3 py-3 text-right font-medium">p95</th>
            <th scope="col" className="px-3 py-3 text-right font-medium">p99</th>
            <th scope="col" className="px-3 py-3 text-right font-medium">Failed</th>
            <th scope="col" className="py-3 pr-5 pl-3">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {runs.map((run) => {
            const { totals } = run
            return (
              <tr key={run.id}>
                <td className="py-3 pl-5">
                  <RunSelector run={run} selectedIds={selectedIds} onToggle={onToggle} />
                </td>
                <td className="max-w-72 px-3 py-3">
                  <Link to={`/runs/${run.id}`} className="block truncate font-medium hover:underline">
                    {run.name}
                  </Link>
                  <span className="block truncate text-muted" title={run.profile.targetUrl}>
                    {run.profile.httpMethod} {run.profile.targetUrl}
                  </span>
                  <span className="block text-muted">{describeLoad(run.profile)}</span>
                </td>
                <td className="px-3 py-3">
                  <RunStatusBadge status={run.status} />
                </td>
                <td className="numeric px-3 py-3 whitespace-nowrap">{formatDateTime(run.startedAt)}</td>
                <td className="numeric px-3 py-3 text-right">{formatRate(totals.rps)}</td>
                <td className="numeric px-3 py-3 text-right whitespace-nowrap">{formatLatency(totals.p50Us)}</td>
                <td className="numeric px-3 py-3 text-right whitespace-nowrap">{formatLatency(totals.p95Us)}</td>
                <td className="numeric px-3 py-3 text-right whitespace-nowrap">{formatLatency(totals.p99Us)}</td>
                <td className="numeric px-3 py-3 text-right">{formatPercent(errorRate(totals))}</td>
                <td className="py-3 pr-5 pl-3">
                  <div className="flex justify-end">
                    <RunActions run={run} isDeleting={isDeleting} onDelete={onDelete} />
                  </div>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
