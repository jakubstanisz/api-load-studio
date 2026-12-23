import type { Run } from '../types/run'
import { formatDateTime } from '../utils/format'

interface RunPickerProps {
  label: string
  runs: Run[]
  value?: string
  excludedId?: string
  onChange: (runId: string) => void
}

export function RunPicker({ label, runs, value = '', excludedId, onChange }: RunPickerProps) {
  const isListed = !value || runs.some((run) => run.id === value)
  return (
    <label className="min-w-0 flex-1 basis-72 text-sm font-medium">
      {label}
      <select className="field mt-1 font-normal" value={value} onChange={(event) => onChange(event.target.value)}>
        <option value="">Choose a run</option>
        {!isListed && <option value={value}>Selected run</option>}
        {runs.map((run) => (
          <option key={run.id} value={run.id} disabled={run.id === excludedId}>
            {run.name}, {formatDateTime(run.startedAt)}
          </option>
        ))}
      </select>
    </label>
  )
}
