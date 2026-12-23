import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { expect, it, vi } from 'vitest'
import { loadTest, page } from '../test/fixtures'
import { renderWithProviders } from '../test/render'
import { server } from '../test/server'
import { SavedLoadTests } from './SavedLoadTests'

it('opens a saved test', async () => {
  server.use(http.get('*/api/load-tests', () => HttpResponse.json(page([loadTest]))))
  const onSelect = vi.fn()
  renderWithProviders(<SavedLoadTests onSelect={onSelect} onDeleted={vi.fn()} />)

  await userEvent.click(await screen.findByRole('button', { name: 'Open Orders' }))

  expect(onSelect).toHaveBeenCalledWith(loadTest)
})

it('deletes a test only after confirmation', async () => {
  const deleted = vi.fn()
  server.use(
    http.get('*/api/load-tests', () => HttpResponse.json(page([loadTest]))),
    http.delete('*/api/load-tests/:id', ({ params }) => {
      deleted(params.id)
      return new HttpResponse(null, { status: 204 })
    }),
  )
  const onDeleted = vi.fn()
  renderWithProviders(<SavedLoadTests onSelect={vi.fn()} onDeleted={onDeleted} />)

  await userEvent.click(await screen.findByRole('button', { name: 'Delete Orders' }))
  expect(deleted).not.toHaveBeenCalled()
  await userEvent.click(screen.getByRole('button', { name: 'Confirm: Delete Orders' }))

  await waitFor(() => expect(onDeleted).toHaveBeenCalledWith(loadTest.id))
  expect(deleted).toHaveBeenCalledWith(loadTest.id)
})

it('recovers from a failed request', async () => {
  server.use(
    http.get('*/api/load-tests', () => HttpResponse.json({ detail: 'Database is down' }, { status: 500 }), {
      once: true,
    }),
    http.get('*/api/load-tests', () => HttpResponse.json(page([]))),
  )
  renderWithProviders(<SavedLoadTests onSelect={vi.fn()} onDeleted={vi.fn()} />)

  expect(await screen.findByRole('alert')).toHaveTextContent('Database is down')
  await userEvent.click(screen.getByRole('button', { name: 'Try again' }))

  expect(await screen.findByText(/Nothing saved yet/)).toBeInTheDocument()
})
