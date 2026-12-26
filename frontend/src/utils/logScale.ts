export interface LogScale {
  ticks: number[]
  position: (value: number) => number
}

const STEPS = [1, 2, 5]

export function createLogScale([min, max]: [number, number]): LogScale {
  const lowerBound = Math.max(min, 1)
  const upperBound = Math.max(max, lowerBound)
  const candidates = createCandidates(upperBound)
  const first = candidates.findLastIndex((tick) => tick <= lowerBound)
  const last = Math.max(
    candidates.findIndex((tick) => tick >= upperBound),
    first + 1,
  )
  const ticks = candidates.slice(first, last + 1)
  const start = Math.log10(ticks[0]!)
  const span = Math.log10(ticks.at(-1)!) - start
  return {
    ticks,
    position: (value) => ((Math.log10(Math.max(value, 1)) - start) / span) * 100,
  }
}

function createCandidates(upperBound: number): number[] {
  const decades = Math.ceil(Math.log10(upperBound)) + 1
  return Array.from({ length: decades + 1 }, (_, decade) => STEPS.map((step) => step * 10 ** decade)).flat()
}
