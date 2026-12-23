import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { totals } from '../test/fixtures'
import { KpiCards } from './KpiCards'

it('shows throughput, errors and latency percentiles', () => {
  render(<KpiCards totals={totals} />)

  expect(screen.getByText('Requests per second').nextSibling).toHaveTextContent('100')
  expect(screen.getByText('Failed').nextSibling).toHaveTextContent('5%')
  expect(screen.getByText('p99 latency').nextSibling).toHaveTextContent('80.0 ms')
  expect(screen.getByRole('img')).toHaveAccessibleName(
    'Latency spread: from 5.00 ms to 120 ms, p50 20.0 ms, p95 45.0 ms, p99 80.0 ms',
  )
})

it('leaves latency empty before the first response', () => {
  const empty = { requestCount: 0, minUs: null, p50Us: null, p95Us: null, p99Us: null, maxUs: null }

  render(<KpiCards totals={{ ...totals, ...empty }} />)

  expect(screen.getByText('p50 latency').nextSibling).toHaveTextContent('–')
  expect(screen.getByText('Failed').nextSibling).toHaveTextContent('–')
  expect(screen.queryByRole('img')).not.toBeInTheDocument()
})
