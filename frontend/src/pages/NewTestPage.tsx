import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'
import { LiveRun } from '../components/LiveRun'
import { LoadTestForm, type FormAction } from '../components/LoadTestForm'
import { SavedLoadTests } from '../components/SavedLoadTests'
import { useSaveLoadTest, useSettings } from '../hooks/useLoadTests'
import { useRuns, useStartRun } from '../hooks/useRuns'
import type { LoadTest, LoadTestRequest } from '../types/loadTest'
import { EMPTY_FORM, toFormValues } from '../utils/loadTestForm'

const RUN_PARAMETER = 'run'

export function NewTestPage() {
  const settings = useSettings()
  const saveLoadTest = useSaveLoadTest()
  const startRun = useStartRun()
  const activeRuns = useRuns({ status: 'RUNNING', page: 0 }, 1)
  const [searchParams, setSearchParams] = useSearchParams()
  const [selected, setSelected] = useState<LoadTest>()
  const [isShownRunActive, setIsShownRunActive] = useState(false)

  const runId = searchParams.get(RUN_PARAMETER)
  const activeRunId = activeRuns.data?.items[0]?.id

  useEffect(() => {
    if (!runId && activeRunId) {
      setSearchParams({ [RUN_PARAMETER]: activeRunId }, { replace: true })
    }
  }, [runId, activeRunId, setSearchParams])

  const select = (loadTest?: LoadTest) => {
    saveLoadTest.reset()
    startRun.reset()
    setSelected(loadTest)
  }

  const handleSubmit = (payload: LoadTestRequest, action: FormAction) => {
    startRun.reset()
    saveLoadTest.mutate(
      { payload, id: selected?.id },
      {
        onSuccess: (loadTest) => {
          setSelected(loadTest)
          if (action === 'run') {
            run(loadTest.id)
          }
        },
      },
    )
  }

  const run = (loadTestId: string) => {
    startRun.mutate(loadTestId, {
      onSuccess: (startedRun) => {
        setIsShownRunActive(true)
        setSearchParams({ [RUN_PARAMETER]: startedRun.id })
      },
    })
  }

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[24rem_minmax(0,1fr)]">
      <div className="space-y-6 max-lg:contents">
        <LoadTestForm
          key={selected?.id ?? 'new'}
          initialValues={selected ? toFormValues(selected.name, selected) : EMPTY_FORM}
          settings={settings.data}
          isEditing={selected !== undefined}
          isPending={saveLoadTest.isPending || startRun.isPending}
          isRunActive={isShownRunActive}
          error={saveLoadTest.error ?? startRun.error}
          onSubmit={handleSubmit}
          onReset={() => select()}
        />
        {saveLoadTest.isSuccess && (
          <p role="status" className="text-sm text-muted">
            Saved “{saveLoadTest.data.name}”.
          </p>
        )}
        <div className="max-lg:order-last">
          <SavedLoadTests
            selectedId={selected?.id}
            onSelect={select}
            onDeleted={(id) => id === selected?.id && select()}
          />
        </div>
      </div>
      {runId ? (
        <LiveRun key={runId} runId={runId} onActiveChange={setIsShownRunActive} />
      ) : (
        <section aria-label="Test run" className="rounded-lg border border-dashed border-line px-6 py-16">
          <h2 className="text-lg font-semibold">No test is running</h2>
          <p className="mt-1 max-w-prose text-muted">
            Fill in the form and choose “Save and run”. Throughput, latency and errors appear here every
            second. To try it without your own API, choose “Fill with demo”.
          </p>
        </section>
      )}
    </div>
  )
}
