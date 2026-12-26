import type { ReactNode } from 'react'
import type { Run } from '../types/run'
import { describeLoad, describeProgress } from '../utils/format'

interface RunHeadingProps {
  run: Run
  level: 'h1' | 'h2'
  actions: ReactNode
}

export function RunHeading({ run, level: Heading, actions }: RunHeadingProps) {
  return (
    <header className="flex flex-wrap items-start justify-between gap-x-8 gap-y-3">
      <div className="min-w-0">
        <Heading className="text-2xl wrap-anywhere">{run.name}</Heading>
        <p className="wrap-anywhere">
          {run.profile.httpMethod} {run.profile.targetUrl}
        </p>
        <p className="numeric text-muted">
          {run.status === 'RUNNING' ? (
            <span aria-hidden className="mr-2 inline-block size-2.5 rounded-full bg-good motion-safe:animate-pulse" />
          ) : null}
          {describeLoad(run.profile)}. {describeProgress(run)}.
        </p>
        {run.failureReason ? <p className="mt-1 text-failure">{run.failureReason}</p> : null}
      </div>
      <div className="flex flex-wrap gap-2">{actions}</div>
    </header>
  )
}
