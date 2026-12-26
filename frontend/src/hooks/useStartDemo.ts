import { useNavigate } from 'react-router'
import { DEMO_FORM, isSameTest, toRequest } from '../utils/loadTestForm'
import { useLoadTests, useSaveLoadTest } from './useLoadTests'
import { useStartRun } from './useRuns'

export function useStartDemo() {
  const navigate = useNavigate()
  const loadTests = useLoadTests()
  const saveLoadTest = useSaveLoadTest()
  const startRun = useStartRun()

  const run = (loadTestId: string) =>
    startRun.mutate(loadTestId, { onSuccess: ({ id }) => void navigate(`/runs/${id}`) })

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
