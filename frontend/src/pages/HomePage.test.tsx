import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { beforeEach, expect, it, vi } from 'vitest'
import { FakeEventSource } from '../test/fakeEventSource'
import { createRun, createSample, loadTest, page } from '../test/fixtures'
import { renderWithProviders } from '../test/render'
import { server } from '../test/server'
import type { LoadTest } from '../types/loadTest'
import type { Run } from '../types/run'
import { DEMO_FORM, toRequest } from '../utils/loadTestForm'
import { HomePage } from './HomePage'

const active = createRun({ id: 'active', name: 'Active', status: 'RUNNING', finishedAt: null })
const saved = vi.fn<(method: string, id: unknown, payload: unknown) => void>()
const started = vi.fn<(loadTestId: unknown) => void>()

function mockRuns(runs: Run[]) {
  server.use(
    http.get('*/api/runs', () => HttpResponse.json(page(runs))),
    http.get('*/api/runs/:id', ({ params }) => {
      const run = runs.find(({ id }) => id === params.id)
      return run
        ? HttpResponse.json({ run, samples: [createSample(1)] })
        : HttpResponse.json({ detail: `Run ${String(params.id)} was not found` }, { status: 404 })
    }),
  )
}

const mockTests = (tests: LoadTest[]) =>
  server.use(http.get('*/api/load-tests', () => HttpResponse.json(page(tests))))

const activeRunHeading = () => screen.findByRole('heading', { name: 'Active' })

beforeEach(() => {
  saved.mockClear()
  started.mockClear()
  FakeEventSource.install()
  mockRuns([createRun()])
  mockTests([loadTest])
  server.use(
    http.get('*/api/settings', () => HttpResponse.json({ allowedTargetHosts: ['localhost'] })),
    http.post('*/api/load-tests', async ({ request }) => {
      saved('POST', undefined, await request.json())
      return HttpResponse.json(loadTest, { status: 201 })
    }),
    http.put('*/api/load-tests/:id', async ({ params, request }) => {
      saved('PUT', params.id, await request.json())
      return HttpResponse.json(loadTest)
    }),
    http.post('*/api/load-tests/:id/runs', ({ params }) => {
      started(params.id)
      mockRuns([active, createRun()])
      return HttpResponse.json(active, { status: 201 })
    }),
  )
})

it('shows the latest run next to the form', async () => {
  renderWithProviders(<HomePage />)

  expect(screen.getByLabelText('Target URL')).toBeInTheDocument()
  expect(await screen.findByRole('link', { name: 'Open details' })).toHaveAttribute('href', '/runs/run-1')
  expect(FakeEventSource.instances).toHaveLength(0)
})

it('saves a new test and follows its run on the same page', async () => {
  renderWithProviders(<HomePage />, '/?run=run-1')

  await userEvent.click(screen.getByRole('button', { name: 'Fill in the demo test' }))
  await userEvent.click(screen.getByRole('button', { name: 'Save and run' }))

  expect(await activeRunHeading()).toBeInTheDocument()
  expect(FakeEventSource.latest.url).toBe('/api/runs/active/stream')
  expect(screen.getByRole('button', { name: 'Cancel run' })).toBeInTheDocument()
  expect(saved).toHaveBeenCalledExactlyOnceWith('POST', undefined, toRequest(DEMO_FORM))
})

it('does not save a second copy when the run could not start', async () => {
  server.use(
    http.post(
      '*/api/load-tests/:id/runs',
      () => HttpResponse.json({ detail: 'The limit of 1 active run(s) has been reached' }, { status: 409 }),
      { once: true },
    ),
  )
  renderWithProviders(<HomePage />)

  await userEvent.click(screen.getByRole('button', { name: 'Fill in the demo test' }))
  await userEvent.click(screen.getByRole('button', { name: 'Save and run' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('The limit of 1 active run(s) has been reached')
  await userEvent.click(screen.getByRole('button', { name: 'Save and run' }))

  expect(await activeRunHeading()).toBeInTheDocument()
  expect(saved.mock.calls.map(([method, id]) => [method, id])).toEqual([
    ['POST', undefined],
    ['PUT', 'load-test-1'],
  ])
})

it('edits a saved test and returns to an empty form', async () => {
  renderWithProviders(<HomePage />)

  await userEvent.click(await screen.findByRole('button', { name: 'Edit Orders' }))
  expect(screen.getByRole('heading', { name: 'Edit test' })).toBeInTheDocument()
  expect(screen.getByLabelText('Name')).toHaveValue('Orders')
  await userEvent.click(screen.getByRole('button', { name: 'Save' }))

  expect(await screen.findByText('Saved “Orders”.')).toBeInTheDocument()
  expect(saved).toHaveBeenCalledExactlyOnceWith('PUT', 'load-test-1', expect.anything())
  await userEvent.click(screen.getByRole('button', { name: 'New test' }))
  expect(screen.getByLabelText('Name')).toHaveValue('')
})

it('runs a saved test', async () => {
  renderWithProviders(<HomePage />)

  await userEvent.click(await screen.findByRole('button', { name: 'Run Orders' }))

  expect(await activeRunHeading()).toBeInTheDocument()
  expect(started).toHaveBeenCalledWith(loadTest.id)
})

it('deletes a saved test only after confirmation and clears its form', async () => {
  const deleted = vi.fn()
  server.use(
    http.delete('*/api/load-tests/:id', ({ params }) => {
      deleted(params.id)
      mockTests([])
      return new HttpResponse(null, { status: 204 })
    }),
  )
  renderWithProviders(<HomePage />)

  await userEvent.click(await screen.findByRole('button', { name: 'Edit Orders' }))
  await userEvent.click(screen.getByRole('button', { name: 'Delete Orders' }))
  expect(deleted).not.toHaveBeenCalled()
  await userEvent.click(screen.getByRole('button', { name: 'Confirm delete: Delete Orders' }))

  expect(await screen.findByText('No tests are saved yet.')).toBeInTheDocument()
  expect(screen.getByRole('heading', { name: 'New test' })).toBeInTheDocument()
})

it('recovers when the saved tests could not be loaded', async () => {
  server.use(
    http.get('*/api/load-tests', () => HttpResponse.json({ detail: 'Database is down' }, { status: 500 }), {
      once: true,
    }),
  )
  renderWithProviders(<HomePage />)

  const alert = await screen.findByRole('alert')
  expect(alert).toHaveTextContent('Database is down')
  await userEvent.click(within(alert).getByRole('button', { name: 'Try again' }))

  expect(await screen.findByRole('button', { name: 'Run Orders' })).toBeInTheDocument()
})

it('offers the latest run when a linked run is gone', async () => {
  renderWithProviders(<HomePage />, '/?run=gone')

  expect(await screen.findByRole('alert')).toHaveTextContent('Run gone was not found')
  await userEvent.click(screen.getByRole('link', { name: 'Show the latest run' }))

  expect(await screen.findByRole('link', { name: 'Open details' })).toBeInTheDocument()
})

async function runDemo() {
  const button = await screen.findByRole('button', { name: 'Run the demo' })
  await waitFor(() => expect(button).toBeEnabled())
  await userEvent.click(button)
  expect(await activeRunHeading()).toBeInTheDocument()
}

it('saves the demo before its first run', async () => {
  mockRuns([])
  mockTests([])
  renderWithProviders(<HomePage />)

  await runDemo()

  expect(saved).toHaveBeenCalledExactlyOnceWith('POST', undefined, toRequest(DEMO_FORM))
  expect(started).toHaveBeenCalledWith(loadTest.id)
})

it('runs a saved demo without saving a copy', async () => {
  mockRuns([])
  mockTests([{ ...loadTest, ...toRequest(DEMO_FORM), id: 'saved-demo' }])
  renderWithProviders(<HomePage />)

  await runDemo()

  expect(saved).not.toHaveBeenCalled()
  expect(started).toHaveBeenCalledWith('saved-demo')
})
