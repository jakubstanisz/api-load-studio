import { expect, it } from 'vitest'
import { describeLoad, formatLatency, formatPercent, formatRate } from './format'

it.each([
  [null, '–'],
  [0, '0.00 ms'],
  [850, '0.85 ms'],
  [42_350, '42.4 ms'],
  [512_000, '512 ms'],
  [1_250_000, '1.25 s'],
])('formats latency of %s microseconds as %s', (micros, expected) => {
  expect(formatLatency(micros)).toBe(expected)
})

it('formats rates with precision that suits their size', () => {
  expect(formatRate(12.34)).toBe('12.3')
  expect(formatRate(12_345.6)).toBe('12,346')
})

it('never rounds a small error rate down to zero', () => {
  expect(formatPercent(0.00001)).toBe('<0.01%')
  expect(formatPercent(0)).toBe('0%')
  expect(formatPercent(0.0213)).toBe('2.13%')
})

it('describes the configured load', () => {
  const profile = {
    targetUrl: 'http://localhost/',
    httpMethod: 'GET' as const,
    headers: {},
    body: null,
    concurrency: 1,
    requestTimeoutMs: 1000,
    durationSeconds: 30,
    totalRequests: null,
  }

  expect(describeLoad(profile)).toBe('1 user for 30 s')
  expect(describeLoad({ ...profile, concurrency: 20, durationSeconds: null, totalRequests: 5000 })).toBe(
    '20 users, 5,000 requests',
  )
})
