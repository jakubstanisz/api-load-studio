export interface LogScale {
  ticks: number[]
  position: (value: number) => number
}

export function createLogScale([min, max]: [number, number]): LogScale {
  const firstDecade = Math.floor(Math.log10(Math.max(min, 1)))
  const lastDecade = Math.max(Math.ceil(Math.log10(Math.max(max, 1))), firstDecade + 1)
  const span = lastDecade - firstDecade
  return {
    ticks: Array.from({ length: span + 1 }, (_, index) => 10 ** (firstDecade + index)),
    position: (value) => ((Math.log10(Math.max(value, 1)) - firstDecade) / span) * 100,
  }
}
