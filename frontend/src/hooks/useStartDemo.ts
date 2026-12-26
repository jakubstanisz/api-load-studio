import type { Run } from '../types/run'
import { DEMO_FORM, isSameTest, toRequest } from '../utils/loadTestForm'
import { useLoadTests, useSaveLoadTest } from './useLoadTests'
import { useStartRun } from './useRuns'

export function useStartDemo(onStarted: (run: Run) => void) {
  const loadTests = useLoadTests()
  const saveLoadTest = useSaveLoadTest()
  const startRun = useStartRun()

  const run = (loadTestId: string) => startRun.mutate(loadTestId, { onSuccess: onStarted })

  const startDemo = () => {
    const demo = toRequest(DEMO_FORM)
    const savedDemo = loadTests.data?.items.find((loadTest) => isSameTest(loadTest, demo))
    if (savedDemo) {
      run(savedDemo.id)
    } else {
      saveLoadTest.mutate({ payload: demo }, { onSuccess: ({ id }) => run(id) })
    }
  }

  return {
    startDemo,
    isPending: loadTests.isPending || saveLoadTest.isPending || startRun.isPending,
    error: saveLoadTest.error ?? startRun.error,
  }
}
