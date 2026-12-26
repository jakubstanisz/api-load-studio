import type { UseMutationResult } from '@tanstack/react-query'
import type { Run } from '../types/run'

interface StartRunButtonProps {
  label: string
  ariaLabel?: string
  loadTestId: string
  startRun: UseMutationResult<Run, Error, string>
  onStarted: (run: Run) => void
}

export function StartRunButton({ label, ariaLabel, loadTestId, startRun, onStarted }: StartRunButtonProps) {
  return (
    <button
      type="button"
      className="btn btn-primary"
      aria-label={ariaLabel}
      disabled={startRun.isPending}
      onClick={() => startRun.mutate(loadTestId, { onSuccess: onStarted })}
    >
      {label}
    </button>
  )
}
