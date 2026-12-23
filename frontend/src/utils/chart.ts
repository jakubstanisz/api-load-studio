import type { MetricsSample } from '../types/run'

export interface ChartAxis {
  ticks: number[]
  max: number
}

const FULL_SECOND_MS = 900
const TIME_STEPS = [1, 2, 5, 10, 15, 30, 60, 120, 300, 600]
const VALUE_STEPS = [1, 2, 2.5, 5, 10]
const MAX_TIME_INTERVALS = 6
const MAX_VALUE_INTERVALS = 5
const TIMER_DELAY_SECONDS = 0.25

export function toFullSeconds(samples: MetricsSample[]): MetricsSample[] {
  const last = samples.at(-1)
  const previous = samples.at(-2)
  return last && previous && last.elapsedMs - previous.elapsedMs < FULL_SECOND_MS
    ? samples.slice(0, -1)
    : samples
}

export function createTimeAxis(lastSecond: number): ChartAxis {
  const max = Math.max(1, Math.ceil(lastSecond - TIMER_DELAY_SECONDS), lastSecond)
  const step =
    TIME_STEPS.find((candidate) => Math.floor(max / candidate) <= MAX_TIME_INTERVALS) ??
    Math.ceil(max / MAX_TIME_INTERVALS / 600) * 600
  return { ticks: createTicks(step, Math.floor(max / step)), max }
}

export function createValueAxis(highest: number): ChartAxis {
  const roughStep = Math.max(highest, 1) / MAX_VALUE_INTERVALS
  const magnitude = 10 ** Math.floor(Math.log10(roughStep))
  const step = VALUE_STEPS.find((candidate) => candidate * magnitude >= roughStep)! * magnitude
  const ticks = createTicks(step, Math.ceil(Math.max(highest, 1) / step))
  return { ticks, max: ticks.at(-1)! }
}

function createTicks(step: number, intervals: number): number[] {
  return Array.from({ length: intervals + 1 }, (_, index) => Number((index * step).toPrecision(12)))
}
