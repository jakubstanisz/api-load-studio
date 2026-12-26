import { Link } from 'react-router'
import type { Run, RunStatus } from '../types/run'
import {
  describeLoad,
  errorRate,
  formatDateTime,
  formatLatency,
  formatPercent,
  formatRate,
  MISSING_VALUE,
} from '../utils/format'

interface RunListProps {
  runs: Run[]
  selectedIds: string[]
  onToggle: (run: Run) => void
}

const MAX_SELECTED = 2

const UNUSUAL_STATUSES: Partial<Record<RunStatus, { label: string; className: string }>> = {
  RUNNING: { label: 'Running now', className: 'text-accent' },
  CANCELLED: { label: 'Cancelled', className: 'text-warning' },
  FAILED: { label: 'Failed', className: 'text-failure' },
}

export function RunList({ runs, selectedIds, onToggle }: RunListProps) {
  return (
    <table className="numeric w-full text-right">
      <thead>
        <tr className="align-bottom [&>th]:pb-2 [&>th]:font-semibold">
          <th scope="col">
            <span className="sr-only">Compare</span>
          </th>
          <th scope="col" className="text-left">
            Test
          </th>
          <th scope="col" className="pl-4 text-left max-lg:hidden">
            Started
          </th>
          <th scope="col" className="pl-4 max-sm:hidden">
            Requests/s
          </th>
          <th scope="col" className="pl-4 max-md:hidden">
            p50
          </th>
          <th scope="col" className="pl-4">
            p95
          </th>
          <th scope="col" className="pl-4 max-md:hidden">
            p99
          </th>
          <th scope="col" className="pl-4">
            Failed
          </th>
        </tr>
      </thead>
      <tbody>
        {runs.map((run) => (
          <RunRow
            key={run.id}
            run={run}
            isSelected={selectedIds.includes(run.id)}
            isSelectionFull={selectedIds.length >= MAX_SELECTED}
            onToggle={onToggle}
          />
        ))}
      </tbody>
    </table>
  )
}

interface RunRowProps {
  run: Run
  isSelected: boolean
  isSelectionFull: boolean
  onToggle: (run: Run) => void
}

function RunRow({ run, isSelected, isSelectionFull, onToggle }: RunRowProps) {
  const { profile, totals } = run
  const isRunning = run.status === 'RUNNING'
  const unusualStatus = UNUSUAL_STATUSES[run.status]
  const startedAt = formatDateTime(run.startedAt)
  const show = (value: string) => (isRunning ? MISSING_VALUE : value)

  return (
    <tr className={`border-t border-line align-baseline [&>td]:py-3 ${isSelected ? 'bg-raised' : ''}`}>
      <td className="pr-3 text-left">
        <label className="-m-2 inline-flex p-2">
          <input
            type="checkbox"
            className="size-4.5 translate-y-0.5 accent-accent"
            aria-label={`Select ${run.name} from ${startedAt} to compare`}
            checked={isSelected}
            disabled={isRunning || (!isSelected && isSelectionFull)}
            onChange={() => onToggle(run)}
          />
        </label>
      </td>
      <td className="w-full max-w-0 text-left">
        <Link to={`/runs/${run.id}`} className="link font-semibold wrap-anywhere">
          {run.name}
        </Link>
        {unusualStatus ? (
          <span className={`ml-3 font-semibold whitespace-nowrap ${unusualStatus.className}`}>
            {unusualStatus.label}
          </span>
        ) : null}
        <span className="block truncate text-muted max-sm:hidden" title={profile.targetUrl}>
          {profile.httpMethod} {profile.targetUrl}
        </span>
        <span className="block text-muted">
          {describeLoad(profile)}
          <span className="sm:hidden">, {show(formatRate(totals.rps))} requests/s</span>
        </span>
        <span className="block text-muted lg:hidden">{startedAt}</span>
      </td>
      <td className="pl-4 text-left whitespace-nowrap max-lg:hidden">{startedAt}</td>
      <td className="pl-4 max-sm:hidden">{show(formatRate(totals.rps))}</td>
      <td className="pl-4 whitespace-nowrap max-md:hidden">{show(formatLatency(totals.p50Us))}</td>
      <td className="pl-4 whitespace-nowrap">{show(formatLatency(totals.p95Us))}</td>
      <td className="pl-4 whitespace-nowrap max-md:hidden">{show(formatLatency(totals.p99Us))}</td>
      <td className="pl-4">{show(formatPercent(errorRate(totals)))}</td>
    </tr>
  )
}
