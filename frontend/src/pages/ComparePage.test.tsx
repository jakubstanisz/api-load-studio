import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { expect, it } from 'vitest'
import { createRun, createSample, page, totals } from '../test/fixtures'
import { renderWithProviders } from '../test/render'
import { server } from '../test/server'
import { setViewport } from '../test/viewport'
import { ComparePage } from './ComparePage'

const first = createRun({ id: 'first', name: 'First' })
const second = createRun({ id: 'second', name: 'Second', totals: { ...totals, rps: 150, p95Us: 90_000 } })
const metric = (baseline: number, candidate: number) => ({
  baseline,
  candidate,
  delta: candidate - baseline,
  deltaPercent: baseline === 0 ? null : ((candidate - baseline) / baseline) * 100,
})

function mockApi(candidateSamples = [1, 2].map(createSample)) {
  server.use(
    http.get('*/api/runs', () => HttpResponse.json(page([second, first]))),
    http.get('*/api/runs/compare', ({ request }) => {
      const isSwapped = new URL(request.url).searchParams.get('baseline') === 'second'
      const [baseline, candidate] = isSwapped ? [second, first] : [first, second]
      return HttpResponse.json({
        baseline,
        candidate,
        metrics: {
          rps: metric(baseline.totals.rps, candidate.totals.rps),
          p50Us: metric(20_000, 20_000),
          p95Us: metric(baseline.totals.p95Us!, candidate.totals.p95Us!),
          p99Us: metric(80_000, 80_000),
          errorRate: metric(0, 0.05),
        },
      })
    }),
    http.get('*/api/runs/:id', ({ params }) =>
      HttpResponse.json({
        run: params.id === 'first' ? first : second,
        samples: params.id === 'first' ? [1, 2, 3].map(createSample) : candidateSamples,
      }),
    ),
  )
}

const row = async (name: string) => within((await screen.findByRole('rowheader', { name })).closest('tr')!)

it('judges each metric in its own direction', async () => {
  mockApi()
  renderWithProviders(<ComparePage />, '/compare?baseline=first&candidate=second')

  const throughput = await row('Requests per second')
  expect(throughput.getByText('+50.0%')).toBeInTheDocument()
  expect(throughput.getByText('Better')).toBeInTheDocument()
  const latency = await row('p95 latency')
  expect(latency.getByText('+100.0%')).toBeInTheDocument()
  expect(latency.getByText('Worse')).toBeInTheDocument()
  expect((await row('p50 latency')).getByText('About the same')).toBeInTheDocument()
  expect((await row('Failed requests')).getByText('Worse')).toBeInTheDocument()
})

it('swaps the compared runs', async () => {
  mockApi()
  renderWithProviders(<ComparePage />, '/compare?baseline=first&candidate=second')
  await row('p95 latency')

  await userEvent.click(screen.getByRole('button', { name: 'Swap' }))

  expect(await screen.findByText('−50.0%')).toBeInTheDocument()
  expect(screen.getByLabelText('Baseline')).toHaveValue('second')
})

it('asks for two runs and prevents choosing the same one twice', async () => {
  mockApi()
  renderWithProviders(<ComparePage />, '/compare?baseline=first')

  expect(await screen.findByText(/Choose two runs/)).toBeInTheDocument()
  const candidates = within(screen.getByLabelText('Compared run'))
  expect(await candidates.findByRole('option', { name: /First/ })).toBeDisabled()
})

it('draws both runs on shared charts', async () => {
  mockApi()
  renderWithProviders(<ComparePage />, '/compare?baseline=first&candidate=second')

  const chart = within((await screen.findByText('p95 latency in each second')).closest('figure')!)
  expect(chart.getByText('Baseline')).toBeInTheDocument()
  expect(chart.getByText('Compared run')).toBeInTheDocument()
})

it('explains missing charts and keeps the comparison', async () => {
  mockApi([])
  renderWithProviders(<ComparePage />, '/compare?baseline=first&candidate=second')

  expect(await screen.findByText(/no values for each second/)).toBeInTheDocument()
  expect((await row('p95 latency')).getByText('Worse')).toBeInTheDocument()
})

it('shows each metric with its change as a card on narrow screens', async () => {
  setViewport('mobile')
  mockApi()
  renderWithProviders(<ComparePage />, '/compare?baseline=first&candidate=second')

  const cards = within(await screen.findByRole('list', { name: 'Compared metrics' })).getAllByRole('listitem')
  expect(cards).toHaveLength(5)
  const throughput = within(cards[0]!)
  expect(throughput.getByRole('heading', { name: 'Requests per second' })).toBeInTheDocument()
  expect(throughput.getByText('+50.0%')).toBeInTheDocument()
  expect(throughput.getByText('Better')).toBeInTheDocument()
  expect(throughput.getByText('150')).toBeInTheDocument()
  expect(screen.queryByRole('table')).not.toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Second' })).toHaveAttribute('href', '/runs/second')
})
