import type { LoadProfile } from '../types/loadTest'
import type { MetricsTotals, Run } from '../types/run'

export const MISSING_VALUE = '–'

const integerFormat = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 })
const decimalFormat = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 })
const dateTimeFormat = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'medium' })

const MICROS_PER_MILLI = 1_000
const MICROS_PER_SECOND = 1_000_000

export function formatCount(value: number): string {
  return integerFormat.format(value)
}

export function formatRate(value: number): string {
  return value < 100 ? decimalFormat.format(value) : integerFormat.format(value)
}

export function formatLatency(micros: number | null): string {
  if (micros === null) {
    return MISSING_VALUE
  }
  if (Math.abs(micros) >= MICROS_PER_SECOND) {
    return `${(micros / MICROS_PER_SECOND).toFixed(2)} s`
  }
  const millis = micros / MICROS_PER_MILLI
  return `${millis.toFixed(Math.abs(millis) < 10 ? 2 : Math.abs(millis) < 100 ? 1 : 0)} ms`
}

export function formatLatencyTick(micros: number): string {
  return micros >= MICROS_PER_SECOND
    ? `${decimalFormat.format(micros / MICROS_PER_SECOND)} s`
    : `${decimalFormat.format(micros / MICROS_PER_MILLI)} ms`
}

export function formatPercent(fraction: number | null): string {
  if (fraction === null) {
    return MISSING_VALUE
  }
  const percent = fraction * 100
  return `${percent > 0 && percent < 0.01 ? '<0.01' : Number(percent.toFixed(2))}%`
}

export function errorRate({ errorCount, requestCount }: MetricsTotals): number | null {
  return requestCount === 0 ? null : errorCount / requestCount
}

export function formatSeconds(millis: number): string {
  return `${decimalFormat.format(millis / 1_000)} s`
}

export function formatDateTime(isoDate: string): string {
  return dateTimeFormat.format(new Date(isoDate))
}

export function describeLoad(profile: LoadProfile): string {
  const users = `${formatCount(profile.concurrency)} ${profile.concurrency === 1 ? 'user' : 'users'}`
  return profile.totalRequests === null
    ? `${users} for ${formatCount(profile.durationSeconds ?? 0)} s`
    : `${users}, ${formatCount(profile.totalRequests)} requests`
}

export function describeProgress({ status, startedAt, finishedAt, profile, totals }: Run): string {
  const elapsed = formatSeconds(totals.elapsedMs)
  switch (status) {
    case 'RUNNING':
      return profile.durationSeconds === null
        ? `Running, ${elapsed} so far`
        : `Running, ${elapsed} of ${formatCount(profile.durationSeconds)} s`
    case 'COMPLETED':
      return `Completed ${formatDateTime(finishedAt ?? startedAt)}`
    case 'CANCELLED':
      return `Cancelled after ${elapsed}`
    case 'FAILED':
      return `Failed after ${elapsed}`
  }
}
