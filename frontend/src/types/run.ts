import type { LoadProfile } from './loadTest'

export const RUN_STATUSES = ['RUNNING', 'COMPLETED', 'CANCELLED', 'FAILED'] as const

export type RunStatus = (typeof RUN_STATUSES)[number]

export interface MetricsSample {
  sequence: number
  elapsedMs: number
  requestCount: number
  successCount: number
  errorCount: number
  rps: number
  p50Us: number | null
  p95Us: number | null
  p99Us: number | null
  maxUs: number | null
}

export interface MetricsTotals {
  elapsedMs: number
  requestCount: number
  successCount: number
  errorCount: number
  abortedCount: number
  rps: number
  minUs: number | null
  meanUs: number | null
  p50Us: number | null
  p95Us: number | null
  p99Us: number | null
  maxUs: number | null
  statusCounts: Record<string, number>
  errorCounts: Record<string, number>
}

export interface MetricsSnapshot {
  sample: MetricsSample
  totals: MetricsTotals
}

export interface Run {
  id: string
  loadTestId: string | null
  name: string
  status: RunStatus
  failureReason: string | null
  startedAt: string
  finishedAt: string | null
  profile: LoadProfile
  totals: MetricsTotals
}

export interface RunDetails {
  run: Run
  samples: MetricsSample[]
}

export interface RunFilters {
  status?: RunStatus
  search?: string
  page: number
}

export interface MetricComparison {
  baseline: number | null
  candidate: number | null
  delta: number | null
  deltaPercent: number | null
}

export type ComparedMetric = 'rps' | 'p50Us' | 'p95Us' | 'p99Us' | 'errorRate'

export interface RunComparison {
  baseline: Run
  candidate: Run
  metrics: Record<ComparedMetric, MetricComparison>
}

export type ExportFormat = 'json' | 'csv'
