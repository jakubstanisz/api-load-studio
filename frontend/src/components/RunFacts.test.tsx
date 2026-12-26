import { render, screen, within } from '@testing-library/react'
import { expect, it } from 'vitest'
import { createRun, totals } from '../test/fixtures'
import { RunFacts } from './RunFacts'

const row = (name: string) => within(screen.getByRole('rowheader', { name }).closest('tr')!)

it('lists HTTP statuses and transport errors with their share', () => {
  const run = createRun({ totals: { ...totals, statusCounts: { '200': 90, '503': 5 }, errorCounts: { TIMEOUT: 5 } } })
  render(<RunFacts run={run} />)

  expect(row('200 success').getByText('90%')).toBeInTheDocument()
  expect(row('503 server error').getByText('5%')).toBeInTheDocument()
  expect(row('No response in time').getByText('5%')).toBeInTheDocument()
})

it('shows every latency percentile and the test setup', () => {
  render(<RunFacts run={createRun()} />)

  expect(row('p95, 1 in 20 is slower').getByText('45.0 ms')).toBeInTheDocument()
  expect(row('Slowest').getByText('120 ms')).toBeInTheDocument()
  expect(row('Duration').getByText('30 s')).toBeInTheDocument()
  expect(row('Accept').getByText('application/json')).toBeInTheDocument()
})

it('leaves results empty before the first response', () => {
  const empty = { minUs: null, p50Us: null, p95Us: null, p99Us: null, maxUs: null, statusCounts: {}, errorCounts: {} }
  render(<RunFacts run={createRun({ totals: { ...totals, ...empty } })} />)

  expect(row('Fastest').getByText('–')).toBeInTheDocument()
  expect(screen.getByText('No responses yet.')).toBeInTheDocument()
})
