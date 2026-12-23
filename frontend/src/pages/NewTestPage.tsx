import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'
import { LiveRun } from '../components/LiveRun'
import { LoadTestForm, type FormAction } from '../components/LoadTestForm'
import { SavedLoadTests } from '../components/SavedLoadTests'
import { StartPanel } from '../components/StartPanel'
import { useLoadTests, useSaveLoadTest, useSettings } from '../hooks/useLoadTests'
import { useRefreshRunLists, useRuns, useStartRun } from '../hooks/useRuns'
import type { LoadTest, LoadTestRequest } from '../types/loadTest'
import { DEMO_FORM, EMPTY_FORM, isSameTest, toFormValues, toRequest } from '../utils/loadTestForm'

const RUN_PARAMETER = 'run'

export function NewTestPage() {
  const settings = useSettings()
  const loadTests = useLoadTests()
  const saveLoadTest = useSaveLoadTest()
  const startRun = useStartRun()
  const refreshRunLists = useRefreshRunLists()
  const activeRuns = useRuns({ status: 'RUNNING', page: 0 }, 1)
  const [searchParams, setSearchParams] = useSearchParams()
  const [selected, setSelected] = useState<LoadTest>()
  const [isShownRunActive, setIsShownRunActive] = useState(false)

  const runId = searchParams.get(RUN_PARAMETER)
  const isPending = saveLoadTest.isPending || startRun.isPending
  const activeRunId = activeRuns.data?.items[0]?.id

  useEffect(() => {
    if (!runId && activeRunId) {
      setSearchParams({ [RUN_PARAMETER]: activeRunId }, { replace: true })
    }
  }, [runId, activeRunId, setSearchParams])

  const handleActiveChange = useCallback(
    (isActive: boolean) => {
      setIsShownRunActive(isActive)
      if (!isActive) {
        void refreshRunLists()
      }
    },
    [refreshRunLists],
  )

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

  const runDemo = () => {
    const demo = toRequest(DEMO_FORM)
    const savedDemo = loadTests.data?.items.find((loadTest) => isSameTest(loadTest, demo))
    saveLoadTest.reset()
    startRun.reset()
    if (savedDemo) {
      run(savedDemo.id)
    } else {
      saveLoadTest.mutate({ payload: demo }, { onSuccess: (loadTest) => run(loadTest.id) })
    }
  }

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[24rem_minmax(0,1fr)]">
      <div className="space-y-6 max-lg:contents">
        <LoadTestForm
          key={selected?.id ?? 'new'}
          initialValues={selected ? toFormValues(selected.name, selected) : EMPTY_FORM}
          settings={settings.data}
          isEditing={selected !== undefined}
          isPending={isPending}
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
        <LiveRun key={runId} runId={runId} onActiveChange={handleActiveChange} />
      ) : (
        <StartPanel isStarting={isPending || loadTests.isPending} onRunDemo={runDemo} />
      )}
    </div>
  )
}
