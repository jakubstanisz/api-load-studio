import { expect, it } from 'vitest'
import { createSample } from '../test/fixtures'
import { createTimeAxis, createValueAxis, toFullSeconds } from './chart'

it('leaves out only a last sample that covers part of a second', () => {
  const samples = [createSample(1), createSample(2)]

  expect(toFullSeconds([...samples, { ...createSample(3), elapsedMs: 2_120 }])).toEqual(samples)
  expect(toFullSeconds([...samples, { ...createSample(3), elapsedMs: 2_990 }])).toHaveLength(3)
  expect(toFullSeconds([{ ...createSample(1), elapsedMs: 300 }])).toHaveLength(1)
  expect(toFullSeconds([])).toEqual([])
})

it.each([
  [3, [0, 1, 2, 3]],
  [24, [0, 5, 10, 15, 20]],
  [30.004, [0, 5, 10, 15, 20, 25, 30]],
  [600, [0, 120, 240, 360, 480, 600]],
  [7_200, [0, 1_200, 2_400, 3_600, 4_800, 6_000, 7_200]],
])('marks round times for a run of %d s', (lastSecond, ticks) => {
  expect(createTimeAxis(lastSecond).ticks).toEqual(ticks)
})

it('never cuts off a late sample', () => {
  expect(createTimeAxis(30.2).max).toBe(30.2)
  expect(createTimeAxis(29.6).max).toBe(30)
})

it.each([
  [0, [0, 0.2, 0.4, 0.6, 0.8, 1]],
  [290, [0, 100, 200, 300]],
  [211_000, [0, 50_000, 100_000, 150_000, 200_000, 250_000]],
])('marks round values up to %d', (highest, ticks) => {
  expect(createValueAxis(highest)).toEqual({ ticks, max: ticks.at(-1) })
})
