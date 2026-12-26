import { render, screen, within } from '@testing-library/react'
import { expect, it } from 'vitest'
import { createRun, totals } from '../test/fixtures'
import { RunFacts } from './RunFacts'

const row = (name: string) => within(screen.getByRole('rowheader', { name }).closest('tr')!)

const outcome = (label: string) => within(screen.getByText(label).closest('li')!)

it('lists HTTP statuses and transport errors with their share', () => {
  const run = createRun({ totals: { ...totals, statusCounts: { '200': 90, '503': 5 }, errorCounts: { TIMEOUT: 5 } } })
  render(<RunFacts run={run} />)

  expect(outcome('200 success').getByText('90%')).toBeInTheDocument()
  expect(outcome('503 server error').getByText('5%')).toBeInTheDocument()
  expect(outcome('No response in time').getByText('5%')).toBeInTheDocument()
})

it('shows the test setup', () => {
  render(<RunFacts run={createRun()} />)

  expect(row('Duration').getByText('30 s')).toBeInTheDocument()
  expect(row('Accept').getByText('application/json')).toBeInTheDocument()
})

it('says when no response has arrived', () => {
  render(<RunFacts run={createRun({ totals: { ...totals, statusCounts: {}, errorCounts: {} } })} />)

  expect(screen.getByText('No responses yet.')).toBeInTheDocument()
})
