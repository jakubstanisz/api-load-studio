import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { Route, Routes } from 'react-router'
import { beforeEach, expect, it, vi } from 'vitest'
import { FakeEventSource } from '../test/fakeEventSource'
import { createRun, createSample } from '../test/fixtures'
import { renderWithProviders } from '../test/render'
import { server } from '../test/server'
import type { Run } from '../types/run'
import { RunPage } from './RunPage'

const running = createRun({ status: 'RUNNING', finishedAt: null })

const mockRun = (run: Run, samples = [createSample(1), createSample(2)]) =>
  server.use(http.get('*/api/runs/:id', ({ params }) => HttpResponse.json({ run: { ...run, id: params.id }, samples })))

function renderPage() {
  renderWithProviders(
    <Routes>
      <Route path="/" element={<p>All runs</p>} />
      <Route path="/runs/:runId" element={<RunPage />} />
    </Routes>,
    '/runs/run-1',
  )
}

beforeEach(() => FakeEventSource.install())

it('shows results, samples and actions of a finished run', async () => {
  mockRun(createRun())
  renderPage()

  expect(await screen.findByRole('heading', { name: 'Orders' })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Export Orders as JSON' })).toHaveAttribute(
    'href',
    '/api/runs/run-1/export?format=json',
  )
  expect(screen.getByRole('link', { name: 'Compare' })).toHaveAttribute('href', '/compare?baseline=run-1')
  expect(screen.getByText('Values for each second')).toBeInTheDocument()
  expect(FakeEventSource.instances).toHaveLength(0)
})

it('follows an active run, cancels it and keeps its result', async () => {
  const cancelled = vi.fn()
  mockRun(running, [])
  server.use(
    http.post('*/api/runs/:id/cancel', ({ params }) => {
      cancelled(params.id)
      return new HttpResponse(null, { status: 202 })
    }),
  )
  renderPage()
  await waitFor(() => expect(FakeEventSource.latest?.url).toBe('/api/runs/run-1/stream'))
  FakeEventSource.latest.emit('snapshot', { run: running, samples: [createSample(1)] })

  expect(screen.getByText(/Running, 2 s of 30 s/)).toBeInTheDocument()
  expect(screen.queryByRole('link', { name: /Export/ })).not.toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Cancel run' }))
  await waitFor(() => expect(cancelled).toHaveBeenCalledWith('run-1'))

  const result = createRun({ status: 'CANCELLED' })
  mockRun(result)
  FakeEventSource.latest.emit('completed', result)

  expect(await screen.findByText(/Cancelled after 2 s/)).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Cancel run' })).not.toBeInTheDocument()
  expect(await screen.findByRole('link', { name: 'Export Orders as CSV' })).toBeInTheDocument()
})

it('runs the same test again and opens the new run', async () => {
  mockRun(createRun())
  server.use(
    http.post('*/api/load-tests/load-test-1/runs', () =>
      HttpResponse.json({ ...running, id: 'run-2' }, { status: 201 }),
    ),
  )
  renderPage()

  await userEvent.click(await screen.findByRole('button', { name: 'Run again' }))
  await waitFor(() => expect(screen.getByRole('link', { name: 'Compare' })).toHaveAttribute('href', '/compare?baseline=run-2'))
})

it('explains why a run could not start', async () => {
  mockRun(createRun())
  server.use(
    http.post('*/api/load-tests/:id/runs', () =>
      HttpResponse.json({ detail: 'The limit of 1 active run(s) has been reached' }, { status: 409 }),
    ),
  )
  renderPage()

  await userEvent.click(await screen.findByRole('button', { name: 'Run again' }))

  expect(await screen.findByRole('alert')).toHaveTextContent('The limit of 1 active run(s) has been reached')
  expect(screen.getByRole('link', { name: 'Show the active run' })).toHaveAttribute('href', '/?status=RUNNING')
})

it('deletes the run after confirmation and returns to the list', async () => {
  mockRun(createRun())
  server.use(http.delete('*/api/runs/run-1', () => new HttpResponse(null, { status: 204 })))
  renderPage()

  await userEvent.click(await screen.findByRole('button', { name: 'Delete run Orders' }))
  await userEvent.click(screen.getByRole('button', { name: 'Confirm delete: Delete run Orders' }))

  expect(await screen.findByText('All runs')).toBeInTheDocument()
})

it('explains that the run does not exist', async () => {
  server.use(
    http.get('*/api/runs/run-1', () => HttpResponse.json({ detail: 'Run run-1 was not found' }, { status: 404 })),
  )
  renderPage()

  expect(await screen.findByRole('heading', { name: 'Run not found' })).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Try again' })).not.toBeInTheDocument()
})
