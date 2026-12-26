import type { ReactNode } from 'react'
import type { Run } from '../types/run'
import { describeLoad, describeProgress } from '../utils/format'

export function RunHeading({ run, actions }: { run: Run; actions: ReactNode }) {
  return (
    <header className="space-y-4">
      <div>
        <h1 className="wrap-anywhere">{run.name}</h1>
        <p className="mt-1 wrap-anywhere">
          {run.profile.httpMethod} {run.profile.targetUrl}
        </p>
        <p className="numeric text-muted">
          {describeLoad(run.profile)}. {describeProgress(run)}.
        </p>
        {run.failureReason ? <p className="mt-1 text-failure">{run.failureReason}</p> : null}
      </div>
      <div className="flex flex-wrap gap-2">{actions}</div>
    </header>
  )
}
