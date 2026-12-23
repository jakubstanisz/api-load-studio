import { useState } from 'react'
import { LoadTestForm } from '../components/LoadTestForm'
import { SavedLoadTests } from '../components/SavedLoadTests'
import { useSaveLoadTest, useSettings } from '../hooks/useLoadTests'
import type { LoadTest, LoadTestRequest } from '../types/loadTest'
import { EMPTY_FORM, toFormValues } from '../utils/loadTestForm'

export function NewTestPage() {
  const settings = useSettings()
  const saveLoadTest = useSaveLoadTest()
  const [selected, setSelected] = useState<LoadTest>()

  const select = (loadTest?: LoadTest) => {
    saveLoadTest.reset()
    setSelected(loadTest)
  }

  const handleSubmit = (payload: LoadTestRequest) => {
    saveLoadTest.mutate({ payload, id: selected?.id }, { onSuccess: setSelected })
  }

  return (
    <div className="max-w-xl space-y-6">
      <LoadTestForm
        key={selected?.id ?? 'new'}
        initialValues={selected ? toFormValues(selected.name, selected) : EMPTY_FORM}
        settings={settings.data}
        isEditing={selected !== undefined}
        isPending={saveLoadTest.isPending}
        isRunActive={false}
        error={saveLoadTest.error}
        onSubmit={handleSubmit}
        onReset={() => select()}
      />
      {saveLoadTest.isSuccess && <p role="status">Saved “{saveLoadTest.data.name}”.</p>}
      <SavedLoadTests
        selectedId={selected?.id}
        onSelect={select}
        onDeleted={(id) => id === selected?.id && select()}
      />
    </div>
  )
}
