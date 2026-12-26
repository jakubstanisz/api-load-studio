import { useDeleteLoadTest, useLoadTests } from '../hooks/useLoadTests'
import { useStartRun } from '../hooks/useRuns'
import type { LoadTest } from '../types/loadTest'
import type { Run } from '../types/run'
import { describeLoad } from '../utils/format'
import { ConfirmButton } from './ConfirmButton'
import { ErrorMessage } from './ErrorMessage'
import { StartRunButton } from './StartRunButton'
import { StartRunError } from './StartRunError'

interface SavedTestsProps {
  onEdit: (loadTest: LoadTest) => void
  onDeleted: (loadTestId: string) => void
  onStarted: (run: Run) => void
}

export function SavedTests({ onEdit, onDeleted, onStarted }: SavedTestsProps) {
  const loadTests = useLoadTests()
  const deleteLoadTest = useDeleteLoadTest()
  const startRun = useStartRun()

  return (
    <section className="panel space-y-3">
      <h2>Saved tests</h2>
      {loadTests.isPending ? <p className="text-muted">Loading tests…</p> : null}
      {loadTests.isError ? <ErrorMessage error={loadTests.error} onRetry={() => void loadTests.refetch()} /> : null}
      {deleteLoadTest.isError ? <ErrorMessage error={deleteLoadTest.error} /> : null}
      {startRun.isError ? <StartRunError error={startRun.error} /> : null}
      {loadTests.data?.items.length === 0 ? <p className="text-muted">No tests are saved yet.</p> : null}
      <ul>
        {loadTests.data?.items.map((loadTest) => (
          <li key={loadTest.id} className="border-t border-line py-3 last:pb-0">
            <h3 className="font-semibold wrap-anywhere">{loadTest.name}</h3>
            <p className="text-base wrap-anywhere text-muted">
              {loadTest.httpMethod} {loadTest.targetUrl}
            </p>
            <p className="text-base text-muted">{describeLoad(loadTest)}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <StartRunButton
                label="Run"
                ariaLabel={`Run ${loadTest.name}`}
                loadTestId={loadTest.id}
                startRun={startRun}
                onStarted={onStarted}
              />
              <button
                type="button"
                className="btn btn-secondary"
                aria-label={`Edit ${loadTest.name}`}
                onClick={() => onEdit(loadTest)}
              >
                Edit
              </button>
              <ConfirmButton
                label="Delete"
                confirmLabel="Confirm delete"
                ariaLabel={`Delete ${loadTest.name}`}
                disabled={deleteLoadTest.isPending}
                onConfirm={() => deleteLoadTest.mutate(loadTest.id, { onSuccess: () => onDeleted(loadTest.id) })}
              />
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
