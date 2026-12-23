import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { FakeEventSource } from '../test/fakeEventSource'
import { createRun, createSample, loadTest, page } from '../test/fixtures'
import { renderWithProviders } from '../test/render'
import { server } from '../test/server'
import type { Run } from '../types/run'
import { NewTestPage } from './NewTestPage'

const running = createRun({ status: 'RUNNING', finishedAt: null })

function mockApi(activeRuns: Run[]) {
  server.use(
    http.get('*/api/settings', () => HttpResponse.json({ allowedTargetHosts: ['localhost'] })),
    http.get('*/api/load-tests', () => HttpResponse.json(page([]))),
    http.get('*/api/runs', () => HttpResponse.json(page(activeRuns))),
    http.post('*/api/load-tests', () => HttpResponse.json(loadTest, { status: 201 })),
  )
}

beforeEach(() => FakeEventSource.install())
afterEach(() => vi.unstubAllGlobals())

it('starts a run, shows live metrics and cancels it', async () => {
  const cancelled = vi.fn()
  mockApi([])
  server.use(
    http.post('*/api/load-tests/:id/runs', () => HttpResponse.json(running, { status: 201 })),
    http.post('*/api/runs/:id/cancel', ({ params }) => {
      cancelled(params.id)
      return new HttpResponse(null, { status: 202 })
    }),
  )
  renderWithProviders(<NewTestPage />)
  expect(await screen.findByText('No test is running')).toBeInTheDocument()

  await userEvent.click(screen.getByRole('button', { name: 'Fill with demo' }))
  await userEvent.click(screen.getByRole('button', { name: 'Save and run' }))
  await waitFor(() => expect(FakeEventSource.instances).not.toHaveLength(0))
  FakeEventSource.latest.emit('snapshot', { run: running, samples: [createSample(1)] })

  expect(screen.getByText('Running')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Save and run' })).toBeDisabled()

  await userEvent.click(screen.getByRole('button', { name: 'Cancel run' }))
  await waitFor(() => expect(cancelled).toHaveBeenCalledWith(running.id))
  FakeEventSource.latest.emit('completed', createRun({ status: 'CANCELLED' }))

  expect(screen.getByText('Cancelled')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Save and run' })).toBeEnabled()
})

it('resumes the active run after a page reload and keeps its result', async () => {
  mockApi([running])
  renderWithProviders(<NewTestPage />)
  await waitFor(() => expect(FakeEventSource.latest?.url).toBe('/api/runs/run-1/stream'))
  FakeEventSource.latest.emit('snapshot', { run: running, samples: [createSample(1)] })
  mockApi([])

  FakeEventSource.latest.emit('completed', createRun())

  expect(await screen.findByText('Completed')).toBeInTheDocument()
  await new Promise((resolve) => setTimeout(resolve, 50))
  expect(screen.getByText('Completed')).toBeInTheDocument()
})

it('explains why a run could not start', async () => {
  mockApi([])
  server.use(
    http.post('*/api/load-tests/:id/runs', () =>
      HttpResponse.json({ detail: 'The limit of 1 active run(s) has been reached' }, { status: 409 }),
    ),
  )
  renderWithProviders(<NewTestPage />)

  await userEvent.click(await screen.findByRole('button', { name: 'Fill with demo' }))
  await userEvent.click(screen.getByRole('button', { name: 'Save and run' }))

  expect(await screen.findByRole('alert')).toHaveTextContent('The limit of 1 active run(s) has been reached')
})
