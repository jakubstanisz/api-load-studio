import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { ApiError } from '../api/client'
import { renderWithProviders } from '../test/render'
import { DEMO_FORM, EMPTY_FORM } from '../utils/loadTestForm'
import { LoadTestForm } from './LoadTestForm'

function renderForm(overrides: Partial<Parameters<typeof LoadTestForm>[0]> = {}) {
  const onSubmit = vi.fn()
  renderWithProviders(
    <LoadTestForm
      initialValues={EMPTY_FORM}
      canFillDemo
      isPending={false}
      error={null}
      onSubmit={onSubmit}
      {...overrides}
    />,
  )
  return onSubmit
}

it('runs the demo test in two clicks', async () => {
  const onSubmit = renderForm()

  await userEvent.click(screen.getByRole('button', { name: 'Fill in the demo test' }))
  await userEvent.click(screen.getByRole('button', { name: 'Save and run' }))

  expect(onSubmit).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ targetUrl: DEMO_FORM.targetUrl, concurrency: 20, durationSeconds: 30 }),
    'run',
  )
})

it('blocks invalid values and marks the fields', async () => {
  const onSubmit = renderForm()

  await userEvent.click(screen.getByRole('button', { name: 'Save' }))

  expect(onSubmit).not.toHaveBeenCalled()
  expect(screen.getByLabelText('Name')).toBeInvalid()
  expect(screen.getByLabelText('Target URL')).toHaveAccessibleDescription(/starts with http/)
})

it('shows server violations next to the field', () => {
  const error = new ApiError(400, 'Request validation failed', [
    { field: 'targetUrl', message: 'host example.com:80 is not on the list of allowed targets' },
  ])

  renderForm({ error })

  expect(screen.getByLabelText('Target URL')).toHaveAccessibleDescription(/not on the list/)
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
})

it('shows errors that belong to no field', () => {
  renderForm({ error: new ApiError(409, 'The limit of 1 active run(s) has been reached') })

  expect(screen.getByRole('alert')).toHaveTextContent('The limit of 1 active run(s) has been reached')
})

it('edits headers and the request limit', async () => {
  const onSubmit = renderForm({ initialValues: DEMO_FORM })

  await userEvent.click(screen.getByRole('button', { name: 'Add header' }))
  await userEvent.type(screen.getByLabelText('Header 1 name'), 'Accept')
  await userEvent.type(screen.getByLabelText('Header 1 value'), 'text/html')
  await userEvent.click(screen.getByLabelText('After a number of requests'))
  await userEvent.click(screen.getByRole('button', { name: 'Save' }))

  expect(onSubmit).toHaveBeenCalledWith(
    expect.objectContaining({ headers: { Accept: 'text/html' }, totalRequests: 1000, durationSeconds: null }),
    'save',
  )
})

it('opens the headers and body when the test already uses them', () => {
  renderForm({ initialValues: { ...EMPTY_FORM, body: '{"id":1}' } })

  expect(screen.getByLabelText('Request body')).toBeVisible()
})

it('reveals a hidden field that has an error', () => {
  renderForm({ error: new ApiError(400, 'Request validation failed', [{ field: 'headers', message: 'Host is not allowed' }]) })

  expect(screen.getByText('Host is not allowed')).toBeVisible()
})

it('moves focus to the first invalid field', async () => {
  renderForm()

  await userEvent.click(screen.getByRole('button', { name: 'Save and run' }))

  expect(screen.getByLabelText('Name')).toHaveFocus()
})
