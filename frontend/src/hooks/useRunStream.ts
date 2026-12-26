import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useReducer, useState } from 'react'
import { runStreamUrl } from '../api/runs'
import type { MetricsSnapshot, Run, RunDetails } from '../types/run'
import { queryKeys } from './queryKeys'

export type ConnectionState = 'connecting' | 'live' | 'reconnecting' | 'closed' | 'failed'

interface StreamState {
  runId: string
  connection: ConnectionState
  details?: RunDetails
}

type StreamAction =
  | { type: 'opened'; runId: string }
  | { type: 'snapshot'; details: RunDetails }
  | { type: 'metrics'; metrics: MetricsSnapshot }
  | { type: 'completed'; run: Run }
  | { type: 'interrupted' }
  | { type: 'failed' }

const MAX_ATTEMPTS = 6
const FIRST_RETRY_DELAY_MS = 1_000
const MAX_RETRY_DELAY_MS = 8_000

export function useRunStream(runId: string, isEnabled = true) {
  const queryClient = useQueryClient()
  const [connectionKey, setConnectionKey] = useState(0)
  const [state, dispatch] = useReducer(reduce, { runId, connection: 'connecting' })

  useEffect(() => {
    if (!isEnabled) {
      return
    }
    let source: EventSource | undefined
    let retryTimer: number | undefined
    let failedAttempts = 0

    const connect = () => {
      source = new EventSource(runStreamUrl(runId))
      source.addEventListener('snapshot', (event) => {
        dispatch({ type: 'snapshot', details: JSON.parse(event.data) as RunDetails })
      })
      source.addEventListener('metrics', (event) => {
        failedAttempts = 0
        dispatch({ type: 'metrics', metrics: JSON.parse(event.data) as MetricsSnapshot })
      })
      source.addEventListener('completed', (event) => {
        source?.close()
        dispatch({ type: 'completed', run: JSON.parse(event.data) as Run })
        void queryClient.invalidateQueries({ queryKey: queryKeys.runs })
      })
      source.onerror = scheduleReconnection
    }

    const scheduleReconnection = () => {
      source?.close()
      failedAttempts += 1
      if (failedAttempts >= MAX_ATTEMPTS) {
        dispatch({ type: 'failed' })
        return
      }
      dispatch({ type: 'interrupted' })
      const delay = Math.min(FIRST_RETRY_DELAY_MS * 2 ** (failedAttempts - 1), MAX_RETRY_DELAY_MS)
      retryTimer = window.setTimeout(connect, delay)
    }

    dispatch({ type: 'opened', runId })
    connect()

    return () => {
      window.clearTimeout(retryTimer)
      source?.close()
    }
  }, [runId, isEnabled, connectionKey, queryClient])

  const reconnect = useCallback(() => setConnectionKey((key) => key + 1), [])

  return { connection: state.connection, details: state.details, reconnect }
}

function reduce(state: StreamState, action: StreamAction): StreamState {
  switch (action.type) {
    case 'opened':
      return {
        runId: action.runId,
        connection: 'connecting',
        details: state.runId === action.runId ? state.details : undefined,
      }
    case 'snapshot':
      return { ...state, connection: 'live', details: action.details }
    case 'metrics':
      return state.details
        ? {
            ...state,
            connection: 'live',
            details: {
              run: { ...state.details.run, totals: action.metrics.totals },
              samples: [...state.details.samples, action.metrics.sample],
            },
          }
        : state
    case 'completed':
      return {
        ...state,
        connection: 'closed',
        details: { run: action.run, samples: state.details?.samples ?? [] },
      }
    case 'interrupted':
      return { ...state, connection: 'reconnecting' }
    case 'failed':
      return { ...state, connection: 'failed' }
  }
}
