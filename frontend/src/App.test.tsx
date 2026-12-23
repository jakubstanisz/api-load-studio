import { screen } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { expect, it } from 'vitest'
import { App } from './App'
import { page } from './test/fixtures'
import { renderWithProviders } from './test/render'
import { server } from './test/server'

it('marks the current page in the navigation', async () => {
  server.use(http.get('*/api/runs', () => HttpResponse.json(page([]))))

  renderWithProviders(<App />, '/history')

  expect(screen.getByRole('link', { name: 'History' })).toHaveAttribute('aria-current', 'page')
  expect(screen.getByRole('link', { name: 'New test' })).not.toHaveAttribute('aria-current')
  expect(await screen.findByText(/No runs yet/)).toBeInTheDocument()
})

it('offers a way back from an unknown address', () => {
  renderWithProviders(<App />, '/unknown')

  expect(screen.getByRole('heading', { name: 'Page not found' })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Go to New test' })).toHaveAttribute('href', '/')
})
