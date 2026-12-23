import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { useLocation } from 'react-router'
import { expect, it, vi } from 'vitest'
import { createRun, page } from '../test/fixtures'
import { renderWithProviders } from '../test/render'
import { server } from '../test/server'
import { setViewport } from '../test/viewport'
import type { Run } from '../types/run'
import { HistoryPage } from './HistoryPage'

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

function renderPage(path = '/history') {
  renderWithProviders(
    <>
      <HistoryPage />
      <CurrentLocation />
    </>,
    path,
  )
}

it('lists runs with export links and protects active ones', async () => {
  mockRuns([active, newer])
  renderPage()

  expect(await screen.findByRole('link', { name: 'Export Newer as CSV' })).toHaveAttribute(
    'href',
    '/api/runs/newer/export?format=csv',
  )
  const activeRow = screen.getByRole('link', { name: 'Active' }).closest('tr')!
  expect(within(activeRow).queryByRole('button')).not.toBeInTheDocument()
  expect(within(activeRow).getByRole('checkbox')).toBeDisabled()
})

it('searches after typing stops and filters by status', async () => {
  const requested = mockRuns([newer])
  renderPage('/history?page=3')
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
  const compare = screen.getByRole('button', { name: /Compare selected/ })
  expect(compare).toBeDisabled()

  await userEvent.click(await screen.findByRole('checkbox', { name: /Select Newer/ }))
  await userEvent.click(screen.getByRole('checkbox', { name: /Select Older/ }))
  await userEvent.click(compare)

  expect(screen.getByText('/compare?baseline=older&candidate=newer')).toBeInTheDocument()
})

it('explains empty results', async () => {
  mockRuns([])
  renderPage('/history?status=FAILED')

  expect(await screen.findByText(/No runs match these filters/)).toBeInTheDocument()
})

it('moves between pages', async () => {
  const requested = mockRuns([newer], 3)
  renderPage()

  await userEvent.click(await screen.findByRole('button', { name: 'Next' }))

  await waitFor(() => expect(requested).toHaveBeenLastCalledWith('?page=1&size=20'))
  expect(await screen.findByText(/Page 2 of 3/)).toBeInTheDocument()
})

it('shows runs as cards with the same actions on a narrow screen', async () => {
  setViewport('mobile')
  mockRuns([newer, older])
  renderPage()

  const card = within((await screen.findByRole('link', { name: 'Newer' })).closest('li')!)
  expect(screen.queryByRole('table')).not.toBeInTheDocument()
  expect(card.getByText('Completed')).toBeInTheDocument()
  expect(card.getByText('45.0 ms')).toBeInTheDocument()
  expect(card.getByText('5%')).toBeInTheDocument()
  expect(card.getByRole('link', { name: 'Export Newer as JSON' })).toBeInTheDocument()
  expect(card.getByRole('button', { name: 'Delete run Newer' })).toBeInTheDocument()

  await userEvent.click(card.getByRole('checkbox'))
  await userEvent.click(screen.getByRole('checkbox', { name: /Select Older/ }))
  await userEvent.click(screen.getByRole('button', { name: /Compare selected/ }))

  expect(screen.getByText('/compare?baseline=older&candidate=newer')).toBeInTheDocument()
})
