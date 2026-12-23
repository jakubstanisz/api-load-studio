import { screen } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { Route, Routes } from 'react-router'
import { expect, it } from 'vitest'
import { createRun, createSample } from '../test/fixtures'
import { renderWithProviders } from '../test/render'
import { server } from '../test/server'
import { RunPage } from './RunPage'

function renderPage() {
  renderWithProviders(
    <Routes>
      <Route path="/runs/:runId" element={<RunPage />} />
    </Routes>,
    '/runs/run-1',
  )
}

it('shows results, samples and actions of a finished run', async () => {
  server.use(
    http.get('*/api/runs/run-1', () =>
      HttpResponse.json({ run: createRun(), samples: [createSample(1), createSample(2)] }),
    ),
  )
  renderPage()

  expect(await screen.findByRole('heading', { name: 'Orders' })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Export Orders as JSON' })).toHaveAttribute(
    'href',
    '/api/runs/run-1/export?format=json',
  )
  expect(screen.getAllByRole('row', { hidden: true })).toHaveLength(3)
  expect(screen.getByText('Accept: application/json')).toBeInTheDocument()
})

it('links an active run to the live view', async () => {
  const run = createRun({ status: 'RUNNING', finishedAt: null })
  server.use(http.get('*/api/runs/run-1', () => HttpResponse.json({ run, samples: [] })))
  renderPage()

  expect(await screen.findByRole('link', { name: 'Watch live' })).toHaveAttribute('href', '/?run=run-1')
  expect(screen.queryByRole('link', { name: /Export/ })).not.toBeInTheDocument()
})

it('explains that the run does not exist', async () => {
  server.use(
    http.get('*/api/runs/run-1', () =>
      HttpResponse.json({ detail: 'Run run-1 was not found' }, { status: 404 }),
    ),
  )
  renderPage()

  expect(await screen.findByRole('heading', { name: 'Run not found' })).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Try again' })).not.toBeInTheDocument()
})
