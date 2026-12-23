import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { FakeEventSource } from '../test/fakeEventSource'
import { createRun, createSample, totals } from '../test/fixtures'
import { useRunStream } from './useRunStream'

const running = createRun({ status: 'RUNNING', finishedAt: null })

function renderStream(runId = 'run-1') {
  const queryClient = new QueryClient()
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
  return renderHook(({ id }) => useRunStream(id), { wrapper, initialProps: { id: runId } })
}

beforeEach(() => {
  vi.useFakeTimers()
  FakeEventSource.install()
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

it('appends live metrics to the snapshot and closes after completion', () => {
  const { result } = renderStream()
  expect(result.current.connection).toBe('connecting')

  FakeEventSource.latest.emit('snapshot', { run: running, samples: [createSample(1)] })
  FakeEventSource.latest.emit('metrics', { sample: createSample(2), totals: { ...totals, rps: 321 } })

  expect(result.current.connection).toBe('live')
  expect(result.current.details?.samples.map((sample) => sample.sequence)).toEqual([1, 2])
  expect(result.current.details?.run.totals.rps).toBe(321)

  FakeEventSource.latest.emit('completed', createRun())

  expect(result.current.connection).toBe('closed')
  expect(result.current.details?.run.status).toBe('COMPLETED')
  expect(FakeEventSource.latest.isClosed).toBe(true)
})

it('reconnects after an interruption and replaces the state with a new snapshot', () => {
  const { result } = renderStream()
  FakeEventSource.latest.emit('snapshot', { run: running, samples: [createSample(1)] })

  FakeEventSource.latest.fail()
  expect(result.current.connection).toBe('reconnecting')
  expect(result.current.details?.samples).toHaveLength(1)

  act(() => vi.advanceTimersByTime(1_000))
  expect(FakeEventSource.instances).toHaveLength(2)
  FakeEventSource.latest.emit('snapshot', { run: running, samples: [1, 2, 3].map(createSample) })

  expect(result.current.connection).toBe('live')
  expect(result.current.details?.samples).toHaveLength(3)
})

it('gives up after repeated failures until the user reconnects', () => {
  const { result } = renderStream()
  for (let attempt = 0; attempt < 6; attempt++) {
    FakeEventSource.latest.fail()
    act(() => vi.advanceTimersByTime(8_000))
  }

  expect(result.current.connection).toBe('failed')
  expect(FakeEventSource.instances).toHaveLength(6)

  act(() => result.current.reconnect())

  expect(result.current.connection).toBe('connecting')
  expect(FakeEventSource.instances).toHaveLength(7)
})

it('closes the old stream when the run changes or the view unmounts', () => {
  const { rerender, result, unmount } = renderStream('run-1')
  const first = FakeEventSource.latest
  first.emit('snapshot', { run: running, samples: [] })

  rerender({ id: 'run-2' })
  expect(first.isClosed).toBe(true)
  expect(result.current.details).toBeUndefined()
  expect(FakeEventSource.latest.url).toBe('/api/runs/run-2/stream')

  unmount()
  expect(FakeEventSource.latest.isClosed).toBe(true)
})
