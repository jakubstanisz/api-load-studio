import { useEffect } from 'react'
import { Link } from 'react-router'
import { useCancelRun } from '../hooks/useRuns'
import { useRunStream } from '../hooks/useRunStream'
import { ConnectionNotice } from './ConnectionNotice'
import { ErrorMessage } from './ErrorMessage'
import { RunHeader } from './RunHeader'
import { RunResults } from './RunResults'

interface LiveRunProps {
  runId: string
  onActiveChange: (isActive: boolean) => void
}

export function LiveRun({ runId, onActiveChange }: LiveRunProps) {
  const { connection, details, reconnect } = useRunStream(runId)
  const cancelRun = useCancelRun()
  const isActive = details?.run.status === 'RUNNING'

  useEffect(() => {
    if (details) {
      onActiveChange(isActive)
    }
  }, [details, isActive, onActiveChange])

  return (
    <section aria-label="Test run" className="space-y-4">
      {details && (
        <RunHeader
          run={details.run}
          actions={
            isActive ? (
              <button
                type="button"
                className="btn btn-danger"
                disabled={cancelRun.isPending || cancelRun.isSuccess}
                onClick={() => cancelRun.mutate(runId)}
              >
                {cancelRun.isPending || cancelRun.isSuccess ? 'Cancelling…' : 'Cancel run'}
              </button>
            ) : (
              <Link to={`/runs/${runId}`} className="btn btn-secondary">
                Open details
              </Link>
            )
          }
        />
      )}
      <ConnectionNotice connection={connection} onReconnect={reconnect} />
      {cancelRun.isError && isActive && <ErrorMessage error={cancelRun.error} />}
      {!details && connection === 'connecting' && <p className="text-muted">Connecting to the run…</p>}
      {details && <RunResults run={details.run} samples={details.samples} />}
    </section>
  )
}
