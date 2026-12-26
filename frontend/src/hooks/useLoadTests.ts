import { skipToken, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { deleteLoadTest, fetchLoadTest, fetchLoadTests, fetchSettings, saveLoadTest } from '../api/loadTests'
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

export function useLoadTest(id?: string) {
  return useQuery({
    queryKey: queryKeys.loadTest(id ?? ''),
    queryFn: id ? () => fetchLoadTest(id) : skipToken,
  })
}

export function useSaveLoadTest() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ payload, id }: { payload: LoadTestRequest; id?: string }) => saveLoadTest(payload, id),
    onSuccess: (loadTest) => {
      queryClient.setQueryData(queryKeys.loadTest(loadTest.id), loadTest)
      return queryClient.invalidateQueries({ queryKey: queryKeys.loadTestList })
    },
  })
}

export function useDeleteLoadTest() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: deleteLoadTest,
    onSuccess: (_, id) => {
      queryClient.removeQueries({ queryKey: queryKeys.loadTest(id) })
      return queryClient.invalidateQueries({ queryKey: queryKeys.loadTestList })
    },
  })
}
