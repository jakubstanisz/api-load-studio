import { expect, it } from 'vitest'
import { createLogScale } from './logScale'

it('covers the values with the nearest round steps', () => {
  const scale = createLogScale([41_000, 123_000])

  expect(scale.ticks).toEqual([20_000, 50_000, 100_000, 200_000])
  expect(scale.position(20_000)).toBeCloseTo(0)
  expect(scale.position(200_000)).toBeCloseTo(100)
  expect(scale.position(100_000)).toBeCloseTo(69.9, 1)
})

it('keeps a usable range when all values are equal', () => {
  const scale = createLogScale([1_000, 1_000])

  expect(scale.ticks).toEqual([1_000, 2_000])
  expect(scale.position(1_000)).toBeCloseTo(0)
})

it('handles values below one microsecond', () => {
  expect(createLogScale([0, 1]).ticks).toEqual([1, 2])
})
