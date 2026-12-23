import type { Page } from '../types/common'
import type { LoadTest } from '../types/loadTest'
import type { MetricsSample, MetricsTotals, Run } from '../types/run'

export const loadTest: LoadTest = {
  id: 'load-test-1',
  name: 'Orders',
  targetUrl: 'http://localhost:8080/orders',
  httpMethod: 'GET',
  headers: { Accept: 'application/json' },
  body: null,
  concurrency: 20,
  requestTimeoutMs: 5000,
  durationSeconds: 30,
  totalRequests: null,
  createdAt: '2026-01-01T10:00:00Z',
  updatedAt: '2026-01-01T10:00:00Z',
}

export const totals: MetricsTotals = {
  elapsedMs: 2000,
  requestCount: 200,
  successCount: 190,
  errorCount: 10,
  abortedCount: 0,
  rps: 100,
  minUs: 5_000,
  meanUs: 21_000,
  p50Us: 20_000,
  p95Us: 45_000,
  p99Us: 80_000,
  maxUs: 120_000,
  statusCounts: { '200': 190, '500': 10 },
  errorCounts: {},
}

export function createRun(overrides: Partial<Run> = {}): Run {
  const { name, targetUrl, httpMethod, headers, body, concurrency } = loadTest
  const { requestTimeoutMs, durationSeconds, totalRequests } = loadTest
  return {
    id: 'run-1',
    loadTestId: loadTest.id,
    name,
    status: 'COMPLETED',
    failureReason: null,
    startedAt: '2026-01-01T10:00:00Z',
    finishedAt: '2026-01-01T10:00:30Z',
    profile: {
      targetUrl,
      httpMethod,
      headers,
      body,
      concurrency,
      requestTimeoutMs,
      durationSeconds,
      totalRequests,
    },
    totals,
    ...overrides,
  }
}

export function createSample(sequence: number): MetricsSample {
  return {
    sequence,
    elapsedMs: sequence * 1000,
    requestCount: 100,
    successCount: 95,
    errorCount: 5,
    rps: 100,
    p50Us: 20_000,
    p95Us: 45_000,
    p99Us: 80_000,
    maxUs: 120_000,
  }
}

export function page<T>(items: T[], overrides: Partial<Page<T>> = {}): Page<T> {
  return { items, page: 0, size: 20, totalItems: items.length, totalPages: items.length ? 1 : 0, ...overrides }
}
