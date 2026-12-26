import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { ApiError } from '../api/client'
import { ErrorMessage } from '../components/ErrorMessage'
import { LoadTestForm, type FormAction } from '../components/LoadTestForm'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useLoadTest, useSaveLoadTest, useSettings } from '../hooks/useLoadTests'
import { useStartRun } from '../hooks/useRuns'
import type { LoadTest, LoadTestRequest } from '../types/loadTest'
import { EMPTY_FORM, toFormValues } from '../utils/loadTestForm'

const NOT_FOUND = 404

export function TestFormPage() {
  const { testId } = useParams()
  const loadTest = useLoadTest(testId)
  useDocumentTitle(testId ? 'Edit test' : 'New test')

  if (!testId) {
    return <TestEditor key="new" />
  }
  if (loadTest.data) {
    return <TestEditor key={testId} loadTest={loadTest.data} />
  }
  if (loadTest.isError) {
    const isMissing = loadTest.error instanceof ApiError && loadTest.error.status === NOT_FOUND
    return (
      <div className="max-w-prose space-y-4">
        <h1>{isMissing ? 'Test not found' : 'Test could not be loaded'}</h1>
        <ErrorMessage error={loadTest.error} onRetry={isMissing ? undefined : () => void loadTest.refetch()} />
        <p>
          <Link to="/tests" className="link">
            See all tests
          </Link>
        </p>
      </div>
    )
  }
  return <p className="text-muted">Loading the test…</p>
}

function TestEditor({ loadTest }: { loadTest?: LoadTest }) {
  const navigate = useNavigate()
  const settings = useSettings()
  const saveLoadTest = useSaveLoadTest()
  const startRun = useStartRun()
  const [savedId, setSavedId] = useState(loadTest?.id)

  const submit = (payload: LoadTestRequest, action: FormAction) => {
    startRun.reset()
    saveLoadTest.mutate(
      { payload, id: savedId },
      {
        onSuccess: ({ id, name }) => {
          setSavedId(id)
          if (action === 'save') {
            void navigate('/tests', { state: { savedName: name } })
            return
          }
          startRun.mutate(id, { onSuccess: (run) => void navigate(`/runs/${run.id}`) })
        },
      },
    )
  }

  return (
    <div className="space-y-6">
      <h1>{loadTest ? 'Edit test' : 'New test'}</h1>
      <LoadTestForm
        initialValues={loadTest ? toFormValues(loadTest.name, loadTest) : EMPTY_FORM}
        settings={settings.data}
        canFillDemo={!loadTest}
        isPending={saveLoadTest.isPending || startRun.isPending}
        error={saveLoadTest.error ?? startRun.error}
        onSubmit={submit}
      />
    </div>
  )
}
