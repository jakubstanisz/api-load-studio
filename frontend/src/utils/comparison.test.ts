import { expect, it } from 'vitest'
import { COMPARED_METRICS, describeChange, judge, summarizeComparison } from './comparison'

const change = (delta: number | null, deltaPercent: number | null) => ({
  baseline: null,
  candidate: null,
  delta,
  deltaPercent,
})

it.each([
  [change(50, 50), true, 'better'],
  [change(50, 50), false, 'worse'],
  [change(-50, -50), false, 'better'],
  [change(0.4, 0.4), true, 'same'],
  [change(0, null), false, 'same'],
  [change(0.02, null), false, 'worse'],
  [change(null, null), false, 'unknown'],
] as const)('judges %o when higher is better: %s as %s', (comparison, isHigherBetter, expected) => {
  expect(judge(comparison, isHigherBetter)).toBe(expected)
})

const [throughput, , p95, , failures] = COMPARED_METRICS

it.each([
  [change(50, 50), throughput, '50.0% higher'],
  [change(-1_500, -12.345), p95, '12.3% lower'],
  [change(0.02, null), failures, '2% higher'],
  [change(0, 0), p95, 'About the same'],
  [change(null, null), p95, 'Not comparable'],
])('describes a change of %o', (comparison, definition, expected) => {
  expect(describeChange(comparison, definition!)).toBe(expected)
})

const metric = (baseline: number | null, candidate: number | null) => {
  const delta = baseline === null || candidate === null ? null : candidate - baseline
  return { baseline, candidate, delta, deltaPercent: delta === null || !baseline ? null : (delta / baseline) * 100 }
}

it('summarizes what changed between two runs', () => {
  const other = metric(20_000, 20_000)

  expect(
    summarizeComparison({
      rps: metric(200, 100),
      p50Us: other,
      p95Us: metric(45_000, 90_000),
      p99Us: other,
      errorRate: metric(0.05, 0.02),
    }),
  ).toEqual([
    'The compared run handled 50.0% fewer requests per second than the baseline.',
    'Its p95 latency rose from 45.0 ms to 90.0 ms.',
    'The share of failed requests fell from 5% to 2%.',
  ])
  expect(
    summarizeComparison({
      rps: metric(0, 100),
      p50Us: other,
      p95Us: metric(null, 90_000),
      p99Us: other,
      errorRate: metric(0.02, 0.02),
    }),
  ).toEqual([
    'The compared run handled 100 requests per second instead of 0.',
    'The share of failed requests stayed at about 2%.',
  ])
})
