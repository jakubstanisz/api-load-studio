import { Link } from 'react-router'
import type { Run } from '../types/run'
import { describeLoad, formatDateTime, formatLatency, formatPercent, formatRate } from '../utils/format'
import { ConfirmButton } from './ConfirmButton'
import { ExportLinks } from './ExportLinks'
import { RunStatusBadge } from './RunStatusBadge'

interface RunTableProps {
  runs: Run[]
  selectedIds: string[]
  isDeleting: boolean
  onToggle: (runId: string) => void
  onDelete: (runId: string) => void
}

const MAX_SELECTED = 2

export function RunTable({ runs, selectedIds, isDeleting, onToggle, onDelete }: RunTableProps) {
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
            const isFinished = run.status !== 'RUNNING'
            const isSelected = selectedIds.includes(run.id)
            return (
              <tr key={run.id}>
                <td className="py-3 pl-5">
                  <input
                    type="checkbox"
                    className="size-4 accent-accent"
                    aria-label={`Select ${run.name} from ${formatDateTime(run.startedAt)} to compare`}
                    checked={isSelected}
                    disabled={!isFinished || (!isSelected && selectedIds.length >= MAX_SELECTED)}
                    onChange={() => onToggle(run.id)}
                  />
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
                <td className="numeric px-3 py-3 text-right">
                  {formatPercent(totals.requestCount === 0 ? null : totals.errorCount / totals.requestCount)}
                </td>
                <td className="py-3 pr-5 pl-3">
                  {isFinished && (
                    <div className="flex justify-end gap-2">
                      <ExportLinks run={run} />
                      <ConfirmButton
                        label="Delete"
                        confirmLabel="Confirm"
                        ariaLabel={`Delete run ${run.name}`}
                        disabled={isDeleting}
                        onConfirm={() => onDelete(run.id)}
                      />
                    </div>
                  )}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
