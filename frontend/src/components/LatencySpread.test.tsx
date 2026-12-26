import { render, screen, within } from '@testing-library/react'
import { expect, it } from 'vitest'
import { totals } from '../test/fixtures'
import { LatencySpread } from './LatencySpread'

const value = (name: string) => within(screen.getByText(name).closest('div')!)

it('shows every percentile between the fastest and the slowest response', () => {
  render(<LatencySpread runs={[{ totals }]} />)

  expect(value('p50').getByText('20.0 ms')).toBeInTheDocument()
  expect(value('p95').getByText('45.0 ms')).toBeInTheDocument()
  expect(value('p99').getByText('80.0 ms')).toBeInTheDocument()
  expect(value('Slowest').getByText('120 ms')).toBeInTheDocument()
})

it('names both runs in a comparison', () => {
  render(
    <LatencySpread
      runs={[
        { title: 'Baseline', totals },
        { title: 'Compared run', totals },
      ]}
    />,
  )

  expect(screen.getAllByRole('heading', { level: 3 }).map(({ textContent }) => textContent)).toEqual([
    'Baseline',
    'Compared run',
  ])
})

it('keeps its place before the first response', () => {
  const waiting = { ...totals, minUs: null, p50Us: null, p95Us: null, p99Us: null, maxUs: null }
  render(<LatencySpread runs={[{ totals: waiting }]} />)

  expect(value('p50').getByText('–')).toBeInTheDocument()
})
