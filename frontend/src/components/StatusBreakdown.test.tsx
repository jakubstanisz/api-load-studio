import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { totals } from '../test/fixtures'
import { StatusBreakdown } from './StatusBreakdown'

it('lists HTTP statuses and transport errors with their share', () => {
  render(
    <StatusBreakdown
      totals={{ ...totals, statusCounts: { '200': 90, '503': 5 }, errorCounts: { TIMEOUT: 5 } }}
    />,
  )

  const rows = screen.getAllByRole('listitem').map((row) => row.textContent)
  expect(rows).toEqual(['200 success90 (90%)', '503 server error5 (5%)', 'No response in time5 (5%)'])
})

it('explains an empty result', () => {
  render(<StatusBreakdown totals={{ ...totals, statusCounts: {}, errorCounts: {} }} />)

  expect(screen.getByText('No responses yet.')).toBeInTheDocument()
})
