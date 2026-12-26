import type { UseMutationResult } from '@tanstack/react-query'
import { useNavigate } from 'react-router'
import type { Run } from '../types/run'

interface StartRunButtonProps {
  label: string
  ariaLabel?: string
  loadTestId: string
  startRun: UseMutationResult<Run, Error, string>
}

export function StartRunButton({ label, ariaLabel, loadTestId, startRun }: StartRunButtonProps) {
  const navigate = useNavigate()

  return (
    <button
      type="button"
      className="btn btn-primary"
      aria-label={ariaLabel}
      disabled={startRun.isPending}
      onClick={() => startRun.mutate(loadTestId, { onSuccess: (run) => void navigate(`/runs/${run.id}`) })}
    >
      {label}
    </button>
  )
}
