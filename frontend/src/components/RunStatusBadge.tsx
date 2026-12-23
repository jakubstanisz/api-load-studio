import type { RunStatus } from '../types/run'

const STATUS_STYLES: Record<RunStatus, { label: string; symbol: string; className: string }> = {
  RUNNING: { label: 'Running', symbol: '●', className: 'text-accent' },
  COMPLETED: { label: 'Completed', symbol: '✓', className: 'text-good' },
  CANCELLED: { label: 'Cancelled', symbol: '■', className: 'text-warning' },
  FAILED: { label: 'Failed', symbol: '✕', className: 'text-critical' },
}

export function RunStatusBadge({ status }: { status: RunStatus }) {
  const { label, symbol, className } = STATUS_STYLES[status]
  return (
    <span className="inline-flex items-center gap-1.5 text-sm font-medium whitespace-nowrap">
      <span aria-hidden className={className}>
        {symbol}
      </span>
      {label}
    </span>
  )
}
