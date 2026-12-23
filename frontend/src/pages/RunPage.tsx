import { Link, useNavigate, useParams } from 'react-router'
import { ApiError } from '../api/client'
import { ConfirmButton } from '../components/ConfirmButton'
import { ErrorMessage } from '../components/ErrorMessage'
import { ExportLinks } from '../components/ExportLinks'
import { RunConfiguration } from '../components/RunConfiguration'
import { RunHeader } from '../components/RunHeader'
import { RunResults } from '../components/RunResults'
import { SamplesTable } from '../components/SamplesTable'
import { useDeleteRun, useRun } from '../hooks/useRuns'

const NOT_FOUND = 404

export function RunPage() {
  const runId = useParams().runId!
  const navigate = useNavigate()
  const details = useRun(runId)
  const deleteRun = useDeleteRun()

  if (details.isPending) {
    return <p className="text-muted">Loading run…</p>
  }
  if (details.isError) {
    const isMissing = details.error instanceof ApiError && details.error.status === NOT_FOUND
    return (
      <div className="max-w-prose space-y-4">
        <h1 className="text-2xl font-semibold">{isMissing ? 'Run not found' : 'Run could not be loaded'}</h1>
        <ErrorMessage error={details.error} onRetry={isMissing ? undefined : () => void details.refetch()} />
        <Link to="/history" className="btn btn-secondary">
          Go to History
        </Link>
      </div>
    )
  }

  const { run, samples } = details.data
  const isActive = run.status === 'RUNNING'

  return (
    <div className="space-y-4">
      <RunHeader
        run={run}
        actions={
          isActive ? (
            <Link to={`/?run=${run.id}`} className="btn btn-primary">
              Watch live
            </Link>
          ) : (
            <>
              <ExportLinks run={run} />
              <Link to={`/compare?baseline=${run.id}`} className="btn btn-secondary">
                Compare
              </Link>
              <ConfirmButton
                label="Delete"
                confirmLabel="Confirm"
                ariaLabel={`Delete run ${run.name}`}
                disabled={deleteRun.isPending}
                onConfirm={() => deleteRun.mutate(run.id, { onSuccess: () => void navigate('/history') })}
              />
            </>
          )
        }
      />
      {deleteRun.isError && <ErrorMessage error={deleteRun.error} />}
      <RunResults run={run} samples={samples} />
      <SamplesTable samples={samples} />
      <RunConfiguration run={run} />
    </div>
  )
}
