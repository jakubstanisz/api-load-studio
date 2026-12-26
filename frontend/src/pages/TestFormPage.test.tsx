import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { Route, Routes, useLocation } from 'react-router'
import { beforeEach, expect, it, vi } from 'vitest'
import { createRun, loadTest, page } from '../test/fixtures'
import { renderWithProviders } from '../test/render'
import { server } from '../test/server'
import { TestFormPage } from './TestFormPage'
import { TestsPage } from './TestsPage'

const saved = vi.fn<(method: string, id?: unknown) => void>()

function CurrentLocation() {
  return <output>{useLocation().pathname}</output>
}

function renderPage(path: string) {
  renderWithProviders(
    <>
      <Routes>
        <Route path="/tests" element={<TestsPage />} />
        <Route path="/tests/new" element={<TestFormPage />} />
        <Route path="/tests/:testId" element={<TestFormPage />} />
        <Route path="*" element={null} />
      </Routes>
      <CurrentLocation />
    </>,
    path,
  )
}

beforeEach(() => {
  saved.mockClear()
  server.use(
    http.get('*/api/settings', () => HttpResponse.json({ allowedTargetHosts: ['localhost'] })),
    http.get('*/api/load-tests', () => HttpResponse.json(page([loadTest]))),
    http.get('*/api/load-tests/load-test-1', () => HttpResponse.json(loadTest)),
    http.post('*/api/load-tests', () => {
      saved('POST')
      return HttpResponse.json(loadTest, { status: 201 })
    }),
    http.put('*/api/load-tests/:id', ({ params }) => {
      saved('PUT', params.id)
      return HttpResponse.json(loadTest)
    }),
    http.post('*/api/load-tests/:id/runs', () => HttpResponse.json(createRun(), { status: 201 })),
  )
})

it('saves a new test, starts it and opens the run', async () => {
  renderPage('/tests/new')

  await userEvent.click(screen.getByRole('button', { name: 'Fill in the demo test' }))
  await userEvent.click(screen.getByRole('button', { name: 'Save and run' }))

  expect(await screen.findByText('/runs/run-1')).toBeInTheDocument()
  expect(saved).toHaveBeenCalledExactlyOnceWith('POST')
})

it('updates an existing test and returns to the list', async () => {
  renderPage('/tests/load-test-1')

  expect(await screen.findByLabelText('Name')).toHaveValue('Orders')
  await userEvent.click(screen.getByRole('button', { name: 'Save' }))

  expect(await screen.findByText('Saved “Orders”.')).toBeInTheDocument()
  expect(saved).toHaveBeenCalledExactlyOnceWith('PUT', 'load-test-1')
})

it('does not save a second copy when the run could not start', async () => {
  server.use(
    http.post(
      '*/api/load-tests/:id/runs',
      () => HttpResponse.json({ detail: 'The limit of 1 active run(s) has been reached' }, { status: 409 }),
      { once: true },
    ),
  )
  renderPage('/tests/new')

  await userEvent.click(screen.getByRole('button', { name: 'Fill in the demo test' }))
  await userEvent.click(screen.getByRole('button', { name: 'Save and run' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('The limit of 1 active run(s) has been reached')
  await userEvent.click(screen.getByRole('button', { name: 'Save and run' }))

  expect(await screen.findByText('/runs/run-1')).toBeInTheDocument()
  expect(saved.mock.calls).toEqual([['POST'], ['PUT', 'load-test-1']])
})

it('explains that the test does not exist', async () => {
  server.use(
    http.get('*/api/load-tests/gone', () => HttpResponse.json({ detail: 'Load test gone was not found' }, { status: 404 })),
  )
  renderPage('/tests/gone')

  await waitFor(() => expect(screen.getByRole('heading', { name: 'Test not found' })).toBeInTheDocument())
  expect(screen.getByRole('link', { name: 'See all tests' })).toHaveAttribute('href', '/tests')
})
