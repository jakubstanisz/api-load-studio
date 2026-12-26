import type { RunFilters } from '../types/run'

export const queryKeys = {
  settings: ['settings'] as const,
  loadTestList: ['load-tests', 'list'] as const,
  loadTest: (id: string) => ['load-tests', 'details', id] as const,
  runs: ['runs'] as const,
  runList: (filters: RunFilters, size: number) => ['runs', 'list', filters, size] as const,
  runLists: ['runs', 'list'] as const,
  run: (runId: string) => ['runs', 'details', runId] as const,
  comparison: (baseline: string, candidate: string) => ['runs', 'compare', baseline, candidate] as const,
}
