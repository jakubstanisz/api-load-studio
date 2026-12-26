import { Link, useNavigate, useParams } from 'react-router'
import { ApiError } from '../api/client'
import { ConfirmButton } from '../components/ConfirmButton'
import { ErrorMessage } from '../components/ErrorMessage'
import { ExportLinks } from '../components/ExportLinks'
import { RunReport } from '../components/RunReport'
import { StartRunButton } from '../components/StartRunButton'
import { StartRunError } from '../components/StartRunError'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useDeleteRun, useRun, useStartRun } from '../hooks/useRuns'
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
          <Link to="/history" className="link">
            See all runs
          </Link>
        </p>
      </div>
    )
  }
  return <RunDetailsReport key={runId} saved={saved.data} />
}

function RunDetailsReport({ saved }: { saved: RunDetails }) {
  const { run } = saved
  const navigate = useNavigate()
  const startRun = useStartRun()
  const deleteRun = useDeleteRun()

  return (
    <RunReport
      saved={saved}
      headingLevel="h1"
      hasSamplesTable
      finishedActions={
        <>
          {run.loadTestId ? (
            <StartRunButton
              label="Run again"
              loadTestId={run.loadTestId}
              startRun={startRun}
              onStarted={({ id }) => void navigate(`/runs/${id}`)}
            />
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
            onConfirm={() => deleteRun.mutate(run.id, { onSuccess: () => void navigate('/history') })}
          />
        </>
      }
      notice={
        <>
          {startRun.isError ? <StartRunError error={startRun.error} /> : null}
          {deleteRun.isError ? <ErrorMessage error={deleteRun.error} /> : null}
        </>
      }
    />
  )
}
