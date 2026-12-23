import { useDeleteLoadTest, useLoadTests } from '../hooks/useLoadTests'
import type { LoadTest } from '../types/loadTest'
import { describeLoad } from '../utils/format'
import { ConfirmButton } from './ConfirmButton'
import { ErrorMessage } from './ErrorMessage'

interface SavedLoadTestsProps {
  selectedId?: string
  onSelect: (loadTest: LoadTest) => void
  onDeleted: (id: string) => void
}

export function SavedLoadTests({ selectedId, onSelect, onDeleted }: SavedLoadTestsProps) {
  const loadTests = useLoadTests()
  const deleteLoadTest = useDeleteLoadTest()

  return (
    <section aria-labelledby="saved-tests" className="panel p-5">
      <h2 id="saved-tests" className="mb-3 text-lg font-semibold">
        Saved tests
      </h2>
      {loadTests.isPending && <p className="text-sm text-muted">Loading saved tests…</p>}
      {loadTests.isError && <ErrorMessage error={loadTests.error} onRetry={() => void loadTests.refetch()} />}
      {deleteLoadTest.isError && <ErrorMessage error={deleteLoadTest.error} />}
      {loadTests.data?.items.length === 0 && (
        <p className="text-sm text-muted">Nothing saved yet. Tests you save or run appear here.</p>
      )}
      <ul className="max-h-96 divide-y divide-line overflow-y-auto">
        {loadTests.data?.items.map((loadTest) => (
          <li key={loadTest.id} className="flex items-center justify-between gap-3 py-3">
            <div className="min-w-0">
              <p className={`truncate font-medium ${loadTest.id === selectedId ? 'text-accent' : ''}`}>
                {loadTest.name}
              </p>
              <p className="truncate text-sm text-muted" title={loadTest.targetUrl}>
                {loadTest.httpMethod} {loadTest.targetUrl}
              </p>
              <p className="text-sm text-muted">{describeLoad(loadTest)}</p>
            </div>
            <div className="flex shrink-0 gap-2">
              <button
                type="button"
                className="btn btn-secondary"
                aria-label={`Open ${loadTest.name}`}
                onClick={() => onSelect(loadTest)}
              >
                Open
              </button>
              <ConfirmButton
                label="Delete"
                confirmLabel="Confirm"
                ariaLabel={`Delete ${loadTest.name}`}
                disabled={deleteLoadTest.isPending}
                onConfirm={() =>
                  deleteLoadTest.mutate(loadTest.id, { onSuccess: () => onDeleted(loadTest.id) })
                }
              />
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
