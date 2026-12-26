import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { useLocation } from 'react-router'
import { expect, it, vi } from 'vitest'
import { createRun, loadTest, page } from '../test/fixtures'
import { renderWithProviders } from '../test/render'
import { server } from '../test/server'
import type { LoadTest } from '../types/loadTest'
import type { Run } from '../types/run'
import { DEMO_FORM, toRequest } from '../utils/loadTestForm'
import { RunsPage } from './RunsPage'

const older = createRun({ id: 'older', name: 'Older', startedAt: '2026-01-01T10:00:00Z' })
const newer = createRun({ id: 'newer', name: 'Newer', startedAt: '2026-01-02T10:00:00Z' })
const active = createRun({ id: 'active', name: 'Active', status: 'RUNNING', finishedAt: null })

function mockRuns(runs: Run[], totalPages = 1) {
  const requested = vi.fn<(query: string) => void>()
  server.use(
    http.get('*/api/runs', ({ request }) => {
      requested(new URL(request.url).search)
      return HttpResponse.json(page(runs, { totalPages, totalItems: runs.length }))
    }),
  )
  return requested
}

function CurrentLocation() {
  const { pathname, search } = useLocation()
  return <output>{pathname + search}</output>
}

function renderPage(path = '/') {
  renderWithProviders(
    <>
      <RunsPage />
      <CurrentLocation />
    </>,
    path,
  )
}

it('lists runs with their results and protects active ones', async () => {
  mockRuns([active, newer])
  renderPage()

  const finishedRow = within((await screen.findByRole('link', { name: 'Newer' })).closest('tr')!)
  expect(finishedRow.getByText('45.0 ms')).toBeInTheDocument()
  expect(finishedRow.getByText('5%')).toBeInTheDocument()
  const activeRow = within(screen.getByRole('link', { name: 'Active' }).closest('tr')!)
  expect(activeRow.getByText('Running now')).toBeInTheDocument()
  expect(activeRow.queryByText('45.0 ms')).not.toBeInTheDocument()
  expect(activeRow.getByRole('checkbox')).toBeDisabled()
})

it('searches after typing stops and filters by status', async () => {
  const requested = mockRuns([newer])
  renderPage('/?page=3')
  await screen.findByText('Newer')

  await userEvent.type(screen.getByLabelText('Search'), 'orders')
  await waitFor(() => expect(requested).toHaveBeenLastCalledWith('?search=orders&page=0&size=20'))
  await userEvent.selectOptions(screen.getByLabelText('Status'), 'FAILED')

  await waitFor(() =>
    expect(requested).toHaveBeenLastCalledWith('?status=FAILED&search=orders&page=0&size=20'),
  )
  expect(requested).toHaveBeenCalledTimes(3)
})

it('opens the comparison with the older run as the baseline', async () => {
  mockRuns([newer, older])
  renderPage()

  await userEvent.click(await screen.findByRole('checkbox', { name: /Select Newer/ }))
  expect(screen.getByText('Select one more run to compare.')).toBeInTheDocument()
  await userEvent.click(screen.getByRole('checkbox', { name: /Select Older/ }))
  await userEvent.click(screen.getByRole('link', { name: 'Compare selected runs' }))

  expect(screen.getByText('/compare?baseline=older&candidate=newer')).toBeInTheDocument()
})

it('explains empty results and clears the filters', async () => {
  mockRuns([])
  renderPage('/?status=FAILED&search=orders')

  expect(await screen.findByText(/No runs match these filters/)).toBeInTheDocument()
  mockRuns([newer])
  await userEvent.click(screen.getByRole('link', { name: 'Show all runs' }))

  expect(await screen.findByRole('link', { name: 'Newer' })).toBeInTheDocument()
  expect(screen.getByLabelText('Search')).toHaveValue('')
})

it('moves between pages', async () => {
  const requested = mockRuns([newer], 3)
  renderPage()

  await userEvent.click(await screen.findByRole('button', { name: 'Next' }))

  await waitFor(() => expect(requested).toHaveBeenLastCalledWith('?page=1&size=20'))
  expect(await screen.findByText(/Page 2 of 3/)).toBeInTheDocument()
})

const started = vi.fn<(loadTestId: unknown) => void>()

function mockDemo(savedTests: LoadTest[]) {
  const saved = vi.fn<(payload: unknown) => void>()
  mockRuns([])
  server.use(
    http.get('*/api/load-tests', () => HttpResponse.json(page(savedTests))),
    http.post('*/api/load-tests', async ({ request }) => {
      saved(await request.json())
      return HttpResponse.json(loadTest, { status: 201 })
    }),
    http.post('*/api/load-tests/:id/runs', ({ params }) => {
      started(params.id)
      return HttpResponse.json(active, { status: 201 })
    }),
  )
  return saved
}

async function runDemo() {
  const button = await screen.findByRole('button', { name: 'Run the demo' })
  await waitFor(() => expect(button).toBeEnabled())
  await userEvent.click(button)
  expect(await screen.findByText('/runs/active')).toBeInTheDocument()
}

it('saves the demo before its first run', async () => {
  const saved = mockDemo([])
  renderPage()

  await runDemo()

  expect(saved).toHaveBeenCalledExactlyOnceWith(toRequest(DEMO_FORM))
  expect(started).toHaveBeenCalledWith(loadTest.id)
})

it('runs a saved demo without saving a copy', async () => {
  const saved = mockDemo([{ ...loadTest, ...toRequest(DEMO_FORM), id: 'saved-demo' }])
  renderPage()

  await runDemo()

  expect(saved).not.toHaveBeenCalled()
  expect(started).toHaveBeenCalledWith('saved-demo')
})
