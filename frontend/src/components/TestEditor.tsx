import { useSaveLoadTest, useSettings } from '../hooks/useLoadTests'
import { useStartRun } from '../hooks/useRuns'
import type { LoadTest, LoadTestRequest } from '../types/loadTest'
import type { Run } from '../types/run'
import { EMPTY_FORM, toFormValues } from '../utils/loadTestForm'
import { LoadTestForm, type FormAction } from './LoadTestForm'

interface TestEditorProps {
  loadTest?: LoadTest
  onSaved: (loadTest: LoadTest) => void
  onReset: () => void
  onStarted: (run: Run) => void
}

export function TestEditor({ loadTest, onSaved, onReset, onStarted }: TestEditorProps) {
  const settings = useSettings()
  const saveLoadTest = useSaveLoadTest()
  const startRun = useStartRun()

  const submit = (payload: LoadTestRequest, action: FormAction) => {
    startRun.reset()
    saveLoadTest.mutate(
      { payload, id: loadTest?.id },
      {
        onSuccess: (saved) => {
          onSaved(saved)
          if (action === 'run') {
            startRun.mutate(saved.id, { onSuccess: onStarted })
          }
        },
      },
    )
  }

  return (
    <section className="panel space-y-4">
      <div className="flex min-h-10.5 items-center justify-between gap-3">
        <h1 className="text-2xl">{loadTest ? 'Edit test' : 'New test'}</h1>
        {loadTest ? (
          <button type="button" className="btn btn-secondary" onClick={onReset}>
            New test
          </button>
        ) : null}
      </div>
      <LoadTestForm
        initialValues={loadTest ? toFormValues(loadTest.name, loadTest) : EMPTY_FORM}
        settings={settings.data}
        canFillDemo={!loadTest}
        isPending={saveLoadTest.isPending || startRun.isPending}
        error={saveLoadTest.error ?? startRun.error}
        onSubmit={submit}
      />
      {saveLoadTest.isSuccess ? <p role="status">Saved “{saveLoadTest.data.name}”.</p> : null}
    </section>
  )
}
