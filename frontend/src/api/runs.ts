import type { Page } from '../types/common'
import type { ExportFormat, Run, RunComparison, RunDetails, RunFilters } from '../types/run'
import { buildUrl, request } from './client'

export function startRun(loadTestId: string): Promise<Run> {
  return request('POST', buildUrl(`/load-tests/${loadTestId}/runs`))
}

export function cancelRun(runId: string): Promise<void> {
  return request('POST', buildUrl(`/runs/${runId}/cancel`))
}

export function fetchRuns(filters: RunFilters, size: number): Promise<Page<Run>> {
  return request('GET', buildUrl('/runs', { ...filters, size }))
}

export function fetchRun(runId: string): Promise<RunDetails> {
  return request('GET', buildUrl(`/runs/${runId}`))
}

export function deleteRun(runId: string): Promise<void> {
  return request('DELETE', buildUrl(`/runs/${runId}`))
}

export function compareRuns(baseline: string, candidate: string): Promise<RunComparison> {
  return request('GET', buildUrl('/runs/compare', { baseline, candidate }))
}

export function runStreamUrl(runId: string): string {
  return buildUrl(`/runs/${runId}/stream`)
}

export function runExportUrl(runId: string, format: ExportFormat): string {
  return buildUrl(`/runs/${runId}/export`, { format })
}
