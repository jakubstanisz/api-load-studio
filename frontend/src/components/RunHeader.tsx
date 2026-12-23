import type { ReactNode } from 'react'
import type { Run } from '../types/run'
import { describeLoad, formatSeconds } from '../utils/format'
import { RunStatusBadge } from './RunStatusBadge'

interface RunHeaderProps {
  run: Run
  actions?: ReactNode
}

export function RunHeader({ run, actions }: RunHeaderProps) {
  const { profile, totals } = run
  return (
    <header className="flex flex-wrap items-start justify-between gap-4">
      <div className="min-w-0">
        <div className="flex flex-wrap items-baseline gap-x-4">
          <h2 className="text-2xl font-semibold break-words">{run.name}</h2>
          <RunStatusBadge status={run.status} />
        </div>
        <p className="mt-1 text-sm break-all text-muted">
          {profile.httpMethod} {profile.targetUrl}
        </p>
        <p className="numeric text-sm text-muted">
          {describeLoad(profile)}, {formatSeconds(totals.elapsedMs)} elapsed
        </p>
        {run.failureReason && <p className="mt-1 text-sm text-critical">{run.failureReason}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  )
}
