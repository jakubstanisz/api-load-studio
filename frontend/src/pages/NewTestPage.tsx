import { useState } from 'react'
import { LoadTestForm } from '../components/LoadTestForm'
import { useSaveLoadTest, useSettings } from '../hooks/useLoadTests'
import type { LoadTestRequest } from '../types/loadTest'
import { EMPTY_FORM } from '../utils/loadTestForm'

export function NewTestPage() {
  const settings = useSettings()
  const saveLoadTest = useSaveLoadTest()
  const [savedName, setSavedName] = useState<string>()

  const handleSubmit = (payload: LoadTestRequest) => {
    saveLoadTest.mutate({ payload }, { onSuccess: (loadTest) => setSavedName(loadTest.name) })
  }

  return (
    <div className="max-w-xl space-y-4">
      <LoadTestForm
        initialValues={EMPTY_FORM}
        settings={settings.data}
        isEditing={false}
        isPending={saveLoadTest.isPending}
        isRunActive={false}
        error={saveLoadTest.error}
        onSubmit={handleSubmit}
        onReset={() => setSavedName(undefined)}
      />
      {savedName && <p role="status">Saved “{savedName}”.</p>}
    </div>
  )
}
