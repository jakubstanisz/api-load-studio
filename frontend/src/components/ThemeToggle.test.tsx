import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, it, vi } from 'vitest'
import { ThemeToggle } from './ThemeToggle'

const root = document.documentElement

afterEach(() => {
  vi.restoreAllMocks()
  delete root.dataset.theme
  localStorage.clear()
})

it('switches to the light theme and back, remembering the choice', async () => {
  render(<ThemeToggle />)

  await userEvent.click(screen.getByRole('button', { name: 'Switch to light theme' }))
  expect(root.dataset.theme).toBe('light')
  expect(localStorage.getItem('theme')).toBe('light')

  await userEvent.click(screen.getByRole('button', { name: 'Switch to dark theme' }))
  expect(root.dataset.theme).toBe('dark')
  expect(localStorage.getItem('theme')).toBe('dark')
})

it('starts from the theme already set on the page', () => {
  root.dataset.theme = 'light'

  render(<ThemeToggle />)

  expect(screen.getByRole('button', { name: 'Switch to dark theme' })).toBeInTheDocument()
})

it('still switches when the browser blocks storage', async () => {
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new Error('blocked')
  })
  render(<ThemeToggle />)

  await userEvent.click(screen.getByRole('button', { name: 'Switch to light theme' }))

  expect(root.dataset.theme).toBe('light')
})
