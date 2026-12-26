import { screen } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { beforeEach, expect, it } from 'vitest'
import { App } from './App'
import { createRun, loadTest, page } from './test/fixtures'
import { renderWithProviders } from './test/render'
import { server } from './test/server'

beforeEach(() =>
  server.use(
    http.get('*/api/runs', () => HttpResponse.json(page([createRun()]))),
    http.get('*/api/load-tests', () => HttpResponse.json(page([loadTest]))),
    http.get('*/api/settings', () => HttpResponse.json({ allowedTargetHosts: ['localhost'] })),
    http.get('*/api/runs/run-1', () => HttpResponse.json({ run: createRun(), samples: [] })),
  ),
)

it('opens on the test form with the charts of the latest run', async () => {
  renderWithProviders(<App />, '/')

  expect(screen.getByRole('heading', { level: 1, name: 'New test' })).toBeInTheDocument()
  expect(await screen.findByRole('heading', { level: 2, name: 'Orders' })).toBeInTheDocument()
  expect(await screen.findByRole('figure')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'New test' })).toHaveAttribute('aria-current', 'page')
  expect(screen.getByRole('link', { name: 'History' })).not.toHaveAttribute('aria-current')
})

it('opens the history with its filters', async () => {
  renderWithProviders(<App />, '/history?status=FAILED')

  expect(await screen.findByRole('heading', { name: 'History' })).toBeInTheDocument()
  expect(screen.getByLabelText('Status')).toHaveValue('FAILED')
})

it('offers a way back from an unknown address', () => {
  renderWithProviders(<App />, '/unknown')

  expect(screen.getByRole('heading', { name: 'Page not found' })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'See all runs' })).toHaveAttribute('href', '/history')
})
