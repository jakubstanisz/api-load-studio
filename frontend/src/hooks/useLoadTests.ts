import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { deleteLoadTest, fetchLoadTests, fetchSettings, saveLoadTest } from '../api/loadTests'
import type { LoadTestRequest } from '../types/loadTest'
import { queryKeys } from './queryKeys'

const SAVED_TESTS_LIMIT = 100

export function useSettings() {
  return useQuery({ queryKey: queryKeys.settings, queryFn: fetchSettings, staleTime: Infinity })
}

export function useLoadTests() {
  return useQuery({
    queryKey: queryKeys.loadTestList,
    queryFn: () => fetchLoadTests(0, SAVED_TESTS_LIMIT),
  })
}

export function useSaveLoadTest() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ payload, id }: { payload: LoadTestRequest; id?: string }) => saveLoadTest(payload, id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.loadTestList }),
  })
}

export function useDeleteLoadTest() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: deleteLoadTest,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.loadTestList }),
  })
}
