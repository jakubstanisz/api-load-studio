import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { createRun, createSample } from '../test/fixtures'
import { RunTimeline } from './RunTimeline'

it('draws throughput, latency and failures in one labelled chart', async () => {
  render(<RunTimeline run={createRun()} samples={[1, 2, 3].map(createSample)} />)

  expect(await screen.findByRole('figure', { name: 'Throughput, latency and failures in each second' })).toBeInTheDocument()
  expect(screen.getAllByRole('heading').map((heading) => heading.textContent)).toEqual([
    'Requests per second',
    'Latency',
    'Failed requests in each second',
  ])
  expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual(['p50', 'p95', 'p99'])
})
