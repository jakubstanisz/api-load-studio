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
    http.get('*/api/runs/run-1', () => HttpResponse.json({ run: createRun(), samples: [] })),
  ),
)

it('marks the current page in the navigation', async () => {
  renderWithProviders(<App />, '/')

  expect(screen.getByRole('link', { name: 'Runs' })).toHaveAttribute('aria-current', 'page')
  expect(screen.getByRole('link', { name: 'Tests' })).not.toHaveAttribute('aria-current')
  expect(await screen.findByRole('link', { name: 'Orders' })).toHaveAttribute('href', '/runs/run-1')
})

it('keeps old history links working with their filters', async () => {
  renderWithProviders(<App />, '/history?status=FAILED')

  expect(await screen.findByRole('heading', { name: 'Runs' })).toBeInTheDocument()
  expect(screen.getByLabelText('Status')).toHaveValue('FAILED')
})

it('keeps old links to a live run working', async () => {
  renderWithProviders(<App />, '/?run=run-1')

  expect(await screen.findByRole('heading', { name: 'Orders' })).toBeInTheDocument()
})

it('offers a way back from an unknown address', () => {
  renderWithProviders(<App />, '/unknown')

  expect(screen.getByRole('heading', { name: 'Page not found' })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'See all runs' })).toHaveAttribute('href', '/')
})
