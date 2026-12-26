import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { createRun, totals } from '../test/fixtures'
import { RunSummary } from './RunSummary'

it('states throughput, latency and failures in sentences', () => {
  const { container } = render(<RunSummary run={createRun({ totals: { ...totals, abortedCount: 3 } })} />)

  expect(container).toHaveTextContent(
    '100 requests per second. Half of the responses took 20.0 ms or less, and 1 in 100 took longer than 80.0 ms.',
  )
  expect(container).toHaveTextContent(
    '10 of 200 requests failed (5%). 3 more were interrupted when the run stopped.',
  )
})

it('says when every request succeeded', () => {
  render(<RunSummary run={createRun({ totals: { ...totals, errorCount: 0 } })} />)

  expect(screen.getByText('All 200 requests succeeded.')).toBeInTheDocument()
})

it('leaves out latency when no response arrived', () => {
  const { container } = render(
    <RunSummary run={createRun({ totals: { ...totals, p50Us: null, p99Us: null, errorCount: 200 } })} />,
  )

  expect(container).not.toHaveTextContent('Half of the responses')
  expect(container).toHaveTextContent('200 of 200 requests failed (100%).')
})

it('explains a run without finished requests', () => {
  const empty = { ...totals, requestCount: 0 }
  const { rerender } = render(<RunSummary run={createRun({ status: 'RUNNING', totals: empty })} />)
  expect(screen.getByText('Waiting for the first responses…')).toBeInTheDocument()

  rerender(<RunSummary run={createRun({ status: 'CANCELLED', totals: empty })} />)
  expect(screen.getByText('No request finished during this run.')).toBeInTheDocument()
})
