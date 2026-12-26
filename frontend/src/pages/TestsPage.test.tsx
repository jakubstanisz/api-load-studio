import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { Route, Routes, useLocation } from 'react-router'
import { expect, it, vi } from 'vitest'
import { createRun, loadTest, page } from '../test/fixtures'
import { renderWithProviders } from '../test/render'
import { server } from '../test/server'
import { TestsPage } from './TestsPage'

function CurrentLocation() {
  return <output>{useLocation().pathname}</output>
}

function renderPage() {
  renderWithProviders(
    <>
      <Routes>
        <Route path="/tests" element={<TestsPage />} />
        <Route path="*" element={null} />
      </Routes>
      <CurrentLocation />
    </>,
    '/tests',
  )
}

const mockTests = (tests = [loadTest]) =>
  server.use(http.get('*/api/load-tests', () => HttpResponse.json(page(tests))))

it('runs a saved test and opens its run', async () => {
  mockTests()
  server.use(
    http.post('*/api/load-tests/load-test-1/runs', () =>
      HttpResponse.json(createRun({ status: 'RUNNING', finishedAt: null }), { status: 201 }),
    ),
  )
  renderPage()

  expect(await screen.findByRole('link', { name: 'Edit Orders' })).toHaveAttribute('href', '/tests/load-test-1')
  await userEvent.click(screen.getByRole('button', { name: 'Run Orders' }))

  expect(await screen.findByText('/runs/run-1')).toBeInTheDocument()
})

it('deletes a test only after confirmation', async () => {
  const deleted = vi.fn()
  mockTests()
  server.use(
    http.delete('*/api/load-tests/:id', ({ params }) => {
      deleted(params.id)
      mockTests([])
      return new HttpResponse(null, { status: 204 })
    }),
  )
  renderPage()

  await userEvent.click(await screen.findByRole('button', { name: 'Delete Orders' }))
  expect(deleted).not.toHaveBeenCalled()
  await userEvent.click(screen.getByRole('button', { name: 'Confirm delete: Delete Orders' }))

  await waitFor(() => expect(deleted).toHaveBeenCalledWith(loadTest.id))
  expect(await screen.findByText('No tests are saved yet')).toBeInTheDocument()
})

it('recovers from a failed request', async () => {
  mockTests([])
  server.use(
    http.get('*/api/load-tests', () => HttpResponse.json({ detail: 'Database is down' }, { status: 500 }), {
      once: true,
    }),
  )
  renderPage()

  expect(await screen.findByRole('alert')).toHaveTextContent('Database is down')
  await userEvent.click(screen.getByRole('button', { name: 'Try again' }))

  expect(await screen.findByText('No tests are saved yet')).toBeInTheDocument()
})
