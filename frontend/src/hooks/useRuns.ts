import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { cancelRun, fetchRuns, startRun } from '../api/runs'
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

export function useCancelRun() {
  return useMutation({ mutationFn: cancelRun })
}
