import type { MetricsTotals } from '../types/run'

export interface Outcome {
  label: string
  count: number
  isFailure: boolean
}

const STATUS_CLASSES: Record<string, string> = {
  '1': 'informational',
  '2': 'success',
  '3': 'redirect',
  '4': 'client error',
  '5': 'server error',
}

const TRANSPORT_ERRORS: Record<string, string> = {
  TIMEOUT: 'No response in time',
  CONNECTION: 'Connection failed',
  OTHER: 'Request could not be sent',
}

const FIRST_ERROR_STATUS = 400

export function listOutcomes({ statusCounts, errorCounts }: MetricsTotals): Outcome[] {
  return [
    ...Object.entries(statusCounts).map(([status, count]) => ({
      label: [status, STATUS_CLASSES[status.charAt(0)]].filter(Boolean).join(' '),
      count,
      isFailure: Number(status) >= FIRST_ERROR_STATUS,
    })),
    ...Object.entries(errorCounts).map(([error, count]) => ({
      label: TRANSPORT_ERRORS[error] ?? error,
      count,
      isFailure: true,
    })),
  ]
}
