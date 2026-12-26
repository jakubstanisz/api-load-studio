import type { ReactNode } from 'react'
import { useCancelRun } from '../hooks/useRuns'
import { useRunStream } from '../hooks/useRunStream'
import type { RunDetails } from '../types/run'
import { ConnectionNotice } from './ConnectionNotice'
import { ErrorMessage } from './ErrorMessage'
import { LatencySpread } from './LatencySpread'
import { RunFacts } from './RunFacts'
import { RunHeading } from './RunHeading'
import { RunNumbers } from './RunNumbers'
import { RunTimeline } from './RunTimeline'
import { SamplesTable } from './SamplesTable'

interface RunReportProps {
  saved: RunDetails
  headingLevel: 'h1' | 'h2'
  finishedActions: ReactNode
  notice?: ReactNode
  hasSamplesTable?: boolean
}

export function RunReport({ saved, headingLevel, finishedActions, notice, hasSamplesTable }: RunReportProps) {
  const isLive = saved.run.status === 'RUNNING'
  const stream = useRunStream(saved.run.id, isLive)
  const { run, samples } = isLive ? (stream.details ?? saved) : saved
  const isRunning = run.status === 'RUNNING'
  const cancelRun = useCancelRun()
  const isCancelling = cancelRun.isPending || cancelRun.isSuccess

  return (
    <article className="min-w-0 space-y-4">
      <RunHeading
        run={run}
        level={headingLevel}
        actions={
          isRunning ? (
            <button
              type="button"
              className="btn btn-danger"
              disabled={isCancelling}
              onClick={() => cancelRun.mutate(run.id)}
            >
              {isCancelling ? 'Cancelling…' : 'Cancel run'}
            </button>
          ) : (
            finishedActions
          )
        }
      />
      {isLive ? <ConnectionNotice connection={stream.connection} onReconnect={stream.reconnect} /> : null}
      {cancelRun.isError && isRunning ? <ErrorMessage error={cancelRun.error} /> : null}
      {notice}
      <div className="grid gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,5fr)]">
        <RunNumbers totals={run.totals} />
        <LatencySpread runs={[{ totals: run.totals }]} />
      </div>
      <RunTimeline run={run} samples={samples} />
      <RunFacts run={run} />
      {hasSamplesTable && !isRunning ? <SamplesTable samples={samples} /> : null}
    </article>
  )
}
