import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { createSample } from '../test/fixtures'
import { RunCharts } from './RunCharts'

it('labels both charts and every latency series', () => {
  render(<RunCharts samples={[1, 2, 3].map(createSample)} />)

  expect(screen.getByText('Requests per second')).toBeInTheDocument()
  expect(screen.getByText('Latency in each second')).toBeInTheDocument()
  expect(['p50', 'p95', 'p99'].map((name) => screen.getByText(name))).toHaveLength(3)
})
