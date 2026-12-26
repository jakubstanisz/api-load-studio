import { Link, useLocation } from 'react-router'
import { ConfirmButton } from '../components/ConfirmButton'
import { DemoIntroduction } from '../components/DemoIntroduction'
import { ErrorMessage } from '../components/ErrorMessage'
import { StartRunButton } from '../components/StartRunButton'
import { StartRunError } from '../components/StartRunError'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useDeleteLoadTest, useLoadTests } from '../hooks/useLoadTests'
import { useStartRun } from '../hooks/useRuns'
import { describeLoad } from '../utils/format'

export function TestsPage() {
  const loadTests = useLoadTests()
  const deleteLoadTest = useDeleteLoadTest()
  const startRun = useStartRun()
  const savedName = (useLocation().state as { savedName?: string } | null)?.savedName
  useDocumentTitle('Tests')

  return (
    <div className="space-y-6">
      <h1>Tests</h1>
      {savedName ? <p role="status">Saved “{savedName}”.</p> : null}
      {loadTests.isPending ? <p className="text-muted">Loading tests…</p> : null}
      {loadTests.isError ? <ErrorMessage error={loadTests.error} onRetry={() => void loadTests.refetch()} /> : null}
      {deleteLoadTest.isError ? <ErrorMessage error={deleteLoadTest.error} /> : null}
      {startRun.isError ? <StartRunError error={startRun.error} /> : null}
      {loadTests.data?.items.length === 0 ? <DemoIntroduction title="No tests are saved yet" /> : null}
      <ul>
        {loadTests.data?.items.map((loadTest) => (
          <li
            key={loadTest.id}
            className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3 border-t border-line py-4"
          >
            <div className="min-w-0 basis-96 max-sm:basis-full sm:flex-1">
              <h2 className="text-lg wrap-anywhere">{loadTest.name}</h2>
              <p className="wrap-anywhere text-muted">
                {loadTest.httpMethod} {loadTest.targetUrl}
              </p>
              <p className="text-muted">{describeLoad(loadTest)}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <StartRunButton
                label="Run"
                ariaLabel={`Run ${loadTest.name}`}
                loadTestId={loadTest.id}
                startRun={startRun}
              />
              <Link to={`/tests/${loadTest.id}`} className="btn btn-secondary" aria-label={`Edit ${loadTest.name}`}>
                Edit
              </Link>
              <ConfirmButton
                label="Delete"
                confirmLabel="Confirm delete"
                ariaLabel={`Delete ${loadTest.name}`}
                disabled={deleteLoadTest.isPending}
                onConfirm={() => deleteLoadTest.mutate(loadTest.id)}
              />
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
