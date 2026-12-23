import type { Run } from '../types/run'
import { formatDateTime } from '../utils/format'
import { ConfirmButton } from './ConfirmButton'
import { ExportLinks } from './ExportLinks'

export interface RunListProps {
  runs: Run[]
  selectedIds: string[]
  isDeleting: boolean
  onToggle: (runId: string) => void
  onDelete: (runId: string) => void
}

const MAX_SELECTED = 2

export function RunSelector({
  run,
  selectedIds,
  onToggle,
}: { run: Run } & Pick<RunListProps, 'selectedIds' | 'onToggle'>) {
  const isSelected = selectedIds.includes(run.id)
  return (
    <input
      type="checkbox"
      className="size-4 shrink-0 accent-accent"
      aria-label={`Select ${run.name} from ${formatDateTime(run.startedAt)} to compare`}
      checked={isSelected}
      disabled={run.status === 'RUNNING' || (!isSelected && selectedIds.length >= MAX_SELECTED)}
      onChange={() => onToggle(run.id)}
    />
  )
}

export function RunActions({
  run,
  isDeleting,
  onDelete,
}: { run: Run } & Pick<RunListProps, 'isDeleting' | 'onDelete'>) {
  if (run.status === 'RUNNING') {
    return null
  }
  return (
    <div className="flex gap-2">
      <ExportLinks run={run} />
      <ConfirmButton
        label="Delete"
        confirmLabel="Confirm"
        ariaLabel={`Delete run ${run.name}`}
        disabled={isDeleting}
        onConfirm={() => onDelete(run.id)}
      />
    </div>
  )
}
