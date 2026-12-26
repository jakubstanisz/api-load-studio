import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { expect, it } from 'vitest'
import { createRun, createSample, page, totals } from '../test/fixtures'
import { renderWithProviders } from '../test/render'
import { server } from '../test/server'
import { ComparePage } from './ComparePage'

const first = createRun({ id: 'first', name: 'First' })
const second = createRun({ id: 'second', name: 'Second', totals: { ...totals, rps: 150, p95Us: 90_000 } })
const metric = (baseline: number, candidate: number) => ({
  baseline,
  candidate,
  delta: candidate - baseline,
  deltaPercent: baseline === 0 ? null : ((candidate - baseline) / baseline) * 100,
})

function mockApi(candidateSamples = [1, 2].map(createSample), other = second) {
  server.use(
    http.get('*/api/runs', () => HttpResponse.json(page([second, first]))),
    http.get('*/api/runs/compare', ({ request }) => {
      const isSwapped = new URL(request.url).searchParams.get('baseline') === 'second'
      const [baseline, candidate] = isSwapped ? [other, first] : [first, other]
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

const row = async (name: string) => within((await screen.findByRole('rowheader', { name: new RegExp(`^${name}`) })).closest('tr')!)

it('states the result and judges each metric in its own direction', async () => {
  mockApi()
  renderWithProviders(<ComparePage />, '/compare?baseline=first&candidate=second')

  expect(
    await screen.findByText('The compared run handled 50.0% more requests per second than the baseline.'),
  ).toBeInTheDocument()
  expect((await row('Requests per second')).getAllByText('50.0% higher')[0]).toHaveTextContent('better')
  expect((await row('p95 latency')).getAllByText('100.0% higher')[0]).toHaveTextContent('worse')
  expect((await row('p50 latency')).getAllByText('About the same')).not.toHaveLength(0)
  expect((await row('Failed requests')).getAllByText('5% higher')[0]).toHaveTextContent('worse')
  expect(screen.getByRole('link', { name: 'Second' })).toHaveAttribute('href', '/runs/second')
  expect(screen.queryByRole('note')).not.toBeInTheDocument()
})

it('warns when the runs used a different load', async () => {
  mockApi([1, 2].map(createSample), { ...second, profile: { ...second.profile, concurrency: 99 } })
  renderWithProviders(<ComparePage />, '/compare?baseline=first&candidate=second')

  expect(await screen.findByRole('note')).toHaveTextContent(/different target or load/)
})

it('swaps the compared runs', async () => {
  mockApi()
  renderWithProviders(<ComparePage />, '/compare?baseline=first&candidate=second')
  await row('p95 latency')

  await userEvent.click(screen.getByRole('button', { name: 'Swap' }))

  expect(await screen.findByText(/handled 33.3% fewer requests/)).toBeInTheDocument()
  expect(screen.getByLabelText('Baseline')).toHaveValue('second')
})

it('asks for two runs and prevents choosing the same one twice', async () => {
  mockApi()
  renderWithProviders(<ComparePage />, '/compare?baseline=first')

  expect(await screen.findByText(/Choose two runs/)).toBeInTheDocument()
  const candidates = within(screen.getByLabelText('Compared run'))
  expect(await candidates.findByRole('option', { name: /First/ })).toBeDisabled()
})

it('draws both runs on one chart', async () => {
  mockApi()
  renderWithProviders(<ComparePage />, '/compare?baseline=first&candidate=second')

  const chart = within(await screen.findByRole('figure', { name: 'Both runs in each second' }))
  expect(chart.getAllByRole('heading').map(({ textContent }) => textContent)).toEqual([
    'Requests per second',
    'p95 latency',
  ])
  expect(chart.getAllByRole('listitem').map(({ textContent }) => textContent)).toEqual([
    'Baseline',
    'Compared run',
    'Baseline',
    'Compared run',
  ])
})

it('explains missing charts and keeps the comparison', async () => {
  mockApi([])
  renderWithProviders(<ComparePage />, '/compare?baseline=first&candidate=second')

  expect(await screen.findByText(/no values for each second/)).toBeInTheDocument()
  expect((await row('p95 latency')).getAllByText('100.0% higher')).not.toHaveLength(0)
})
