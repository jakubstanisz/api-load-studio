import { Link, useNavigate, useParams } from 'react-router'
import { ApiError } from '../api/client'
import { ConfirmButton } from '../components/ConfirmButton'
import { ConnectionNotice } from '../components/ConnectionNotice'
import { ErrorMessage } from '../components/ErrorMessage'
import { ExportLinks } from '../components/ExportLinks'
import { LatencySpread } from '../components/LatencySpread'
import { RunFacts } from '../components/RunFacts'
import { RunHeading } from '../components/RunHeading'
import { RunSummary } from '../components/RunSummary'
import { RunTimeline } from '../components/RunTimeline'
import { SamplesTable } from '../components/SamplesTable'
import { StartRunButton } from '../components/StartRunButton'
import { StartRunError } from '../components/StartRunError'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useCancelRun, useDeleteRun, useRun, useStartRun } from '../hooks/useRuns'
import { useRunStream } from '../hooks/useRunStream'
import type { RunDetails } from '../types/run'

const NOT_FOUND = 404

export function RunPage() {
  const runId = useParams().runId!
  const saved = useRun(runId)
  useDocumentTitle(saved.data?.run.name ?? 'Run')

  if (saved.isPending) {
    return <p className="text-muted">Loading the run…</p>
  }
  if (saved.isError && !saved.data) {
    const isMissing = saved.error instanceof ApiError && saved.error.status === NOT_FOUND
    return (
      <div className="max-w-prose space-y-4">
        <h1>{isMissing ? 'Run not found' : 'Run could not be loaded'}</h1>
        <ErrorMessage error={saved.error} onRetry={isMissing ? undefined : () => void saved.refetch()} />
        <p>
          <Link to="/" className="link">
            See all runs
          </Link>
        </p>
      </div>
    )
  }
  return <RunReport key={runId} saved={saved.data} />
}

function RunReport({ saved }: { saved: RunDetails }) {
  const isLive = saved.run.status === 'RUNNING'
  const stream = useRunStream(saved.run.id, isLive)
  const { run, samples } = isLive ? (stream.details ?? saved) : saved
  const isRunning = run.status === 'RUNNING'
  const navigate = useNavigate()
  const startRun = useStartRun()
  const cancelRun = useCancelRun()
  const deleteRun = useDeleteRun()
  const isCancelling = cancelRun.isPending || cancelRun.isSuccess

  return (
    <article className="space-y-8">
      <RunHeading
        run={run}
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
            <>
              {run.loadTestId ? (
                <StartRunButton label="Run again" loadTestId={run.loadTestId} startRun={startRun} />
              ) : null}
              <Link to={`/compare?baseline=${run.id}`} className="btn btn-secondary">
                Compare
              </Link>
              <ExportLinks run={run} />
              <ConfirmButton
                label="Delete"
                confirmLabel="Confirm delete"
                ariaLabel={`Delete run ${run.name}`}
                disabled={deleteRun.isPending}
                onConfirm={() => deleteRun.mutate(run.id, { onSuccess: () => void navigate('/') })}
              />
            </>
          )
        }
      />
      {isLive ? <ConnectionNotice connection={stream.connection} onReconnect={stream.reconnect} /> : null}
      {startRun.isError ? <StartRunError error={startRun.error} /> : null}
      {cancelRun.isError && isRunning ? <ErrorMessage error={cancelRun.error} /> : null}
      {deleteRun.isError ? <ErrorMessage error={deleteRun.error} /> : null}
      <RunSummary run={run} />
      <RunTimeline run={run} samples={samples} />
      <LatencySpread runs={[{ totals: run.totals }]} />
      <RunFacts run={run} />
      {isRunning ? null : <SamplesTable samples={samples} />}
    </article>
  )
}
