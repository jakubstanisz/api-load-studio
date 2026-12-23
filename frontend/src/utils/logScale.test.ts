import { expect, it } from 'vitest'
import { createLogScale } from './logScale'

it('covers whole decades around the values', () => {
  const scale = createLogScale([2_000, 150_000])

  expect(scale.ticks).toEqual([1_000, 10_000, 100_000, 1_000_000])
  expect(scale.position(1_000)).toBeCloseTo(0)
  expect(scale.position(1_000_000)).toBeCloseTo(100)
  expect(scale.position(10_000)).toBeCloseTo(33.33, 1)
})

it('keeps a usable range when all values are equal', () => {
  const scale = createLogScale([1_000, 1_000])

  expect(scale.ticks).toEqual([1_000, 10_000])
  expect(scale.position(1_000)).toBeCloseTo(0)
})
