import { QueryClient } from '@tanstack/react-query'
import { ApiError } from './client'

const MAX_RETRIES = 2
const FIRST_SERVER_ERROR = 500

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: (failureCount, error) => isTemporary(error) && failureCount < MAX_RETRIES,
        staleTime: 5_000,
      },
    },
  })
}

function isTemporary(error: Error): boolean {
  return !(error instanceof ApiError) || error.status === 0 || error.status >= FIRST_SERVER_ERROR
}
