import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { expect, it } from 'vitest'
import { App } from './App'

function renderAt(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

it('marks the current page in the navigation', () => {
  renderAt('/history')

  expect(screen.getByRole('link', { name: 'History' })).toHaveAttribute('aria-current', 'page')
  expect(screen.getByRole('link', { name: 'New test' })).not.toHaveAttribute('aria-current')
})

it('offers a way back from an unknown address', () => {
  renderAt('/unknown')

  expect(screen.getByRole('heading', { name: 'Page not found' })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Go to New test' })).toHaveAttribute('href', '/')
})
