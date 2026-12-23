import { expect, it } from 'vitest'
import { formatDelta, formatDeltaPercent, judge } from './comparison'
import { formatLatency } from './format'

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

it('writes the sign of a change', () => {
  expect(formatDelta(-1_500, formatLatency)).toBe('−1.50 ms')
  expect(formatDelta(1_500, formatLatency)).toBe('+1.50 ms')
  expect(formatDeltaPercent(-12.345)).toBe('−12.3%')
  expect(formatDeltaPercent(null)).toBe('–')
})
