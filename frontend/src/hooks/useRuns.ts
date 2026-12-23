import { keepPreviousData, skipToken, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'
import { cancelRun, compareRuns, deleteRun, fetchRun, fetchRuns, startRun } from '../api/runs'
import type { RunFilters } from '../types/run'
import { queryKeys } from './queryKeys'

export function useRuns(filters: RunFilters, size: number) {
  return useQuery({
    queryKey: queryKeys.runList(filters, size),
    queryFn: () => fetchRuns(filters, size),
    placeholderData: keepPreviousData,
  })
}

export function useStartRun() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: startRun,
    onSettled: () => queryClient.invalidateQueries({ queryKey: queryKeys.runs }),
  })
}

export function useRefreshRunLists() {
  const queryClient = useQueryClient()
  return useCallback(() => queryClient.invalidateQueries({ queryKey: queryKeys.runLists }), [queryClient])
}

export function useCancelRun() {
  return useMutation({ mutationFn: cancelRun })
}

export function useRun(runId: string) {
  return useQuery({ queryKey: queryKeys.run(runId), queryFn: () => fetchRun(runId) })
}

export function useDeleteRun() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: deleteRun,
    onSuccess: (_, runId) => {
      queryClient.removeQueries({ queryKey: queryKeys.run(runId) })
      return queryClient.invalidateQueries({ queryKey: queryKeys.runLists })
    },
  })
}

export function useRunComparison(baseline?: string, candidate?: string) {
  return useQuery({
    queryKey: queryKeys.comparison(baseline ?? '', candidate ?? ''),
    queryFn: baseline && candidate ? () => compareRuns(baseline, candidate) : skipToken,
  })
}
