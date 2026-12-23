import type { FieldViolation, Settings } from '../types/common'
import type { HttpMethod, LoadProfile, LoadTest, LoadTestRequest } from '../types/loadTest'

export type LimitMode = 'duration' | 'requests'

export interface HeaderRow {
  id: string
  name: string
  value: string
}

export interface LoadTestFormValues {
  name: string
  targetUrl: string
  httpMethod: HttpMethod
  headers: HeaderRow[]
  body: string
  concurrency: string
  limitMode: LimitMode
  durationSeconds: string
  totalRequests: string
  requestTimeoutMs: string
}

export type FormField = Exclude<keyof LoadTestFormValues, 'limitMode'>

export type FormErrors = Partial<Record<FormField, string>>

export const EMPTY_FORM: LoadTestFormValues = {
  name: '',
  targetUrl: '',
  httpMethod: 'GET',
  headers: [],
  body: '',
  concurrency: '10',
  limitMode: 'duration',
  durationSeconds: '30',
  totalRequests: '1000',
  requestTimeoutMs: '5000',
}

export const DEMO_FORM: LoadTestFormValues = {
  ...EMPTY_FORM,
  name: 'Demo endpoint',
  targetUrl: 'http://localhost:8080/api/demo/simulate?delayMs=40&jitterMs=60&errorRate=0.02',
  concurrency: '20',
}

export function createHeaderRow(name = '', value = ''): HeaderRow {
  return { id: crypto.randomUUID(), name, value }
}

export function toFormValues(name: string, profile: LoadProfile): LoadTestFormValues {
  return {
    name,
    targetUrl: profile.targetUrl,
    httpMethod: profile.httpMethod,
    headers: Object.entries(profile.headers).map(([header, value]) => createHeaderRow(header, value)),
    body: profile.body ?? '',
    concurrency: String(profile.concurrency),
    limitMode: profile.totalRequests === null ? 'duration' : 'requests',
    durationSeconds: String(profile.durationSeconds ?? EMPTY_FORM.durationSeconds),
    totalRequests: String(profile.totalRequests ?? EMPTY_FORM.totalRequests),
    requestTimeoutMs: String(profile.requestTimeoutMs),
  }
}

export function toRequest(values: LoadTestFormValues): LoadTestRequest {
  const usesDuration = values.limitMode === 'duration'
  return {
    name: values.name.trim(),
    targetUrl: values.targetUrl.trim(),
    httpMethod: values.httpMethod,
    headers: Object.fromEntries(
      values.headers
        .filter((header) => header.name.trim())
        .map((header) => [header.name.trim(), header.value]),
    ),
    body: values.body || null,
    concurrency: Number(values.concurrency),
    requestTimeoutMs: Number(values.requestTimeoutMs),
    durationSeconds: usesDuration ? Number(values.durationSeconds) : null,
    totalRequests: usesDuration ? null : Number(values.totalRequests),
  }
}

export function isSameTest(loadTest: LoadTest, request: LoadTestRequest): boolean {
  return Object.entries(request).every(
    ([field, value]) => JSON.stringify(loadTest[field as keyof LoadTestRequest]) === JSON.stringify(value),
  )
}

export function validateForm(values: LoadTestFormValues, limits?: Settings['limits']): FormErrors {
  const errors: FormErrors = {}
  if (!values.name.trim()) {
    errors.name = 'Enter a name for this test'
  }
  if (!isHttpUrl(values.targetUrl.trim())) {
    errors.targetUrl = 'Enter a full URL that starts with http:// or https://'
  }
  const headerNames = values.headers.map((header) => header.name.trim().toLowerCase()).filter(Boolean)
  if (new Set(headerNames).size !== headerNames.length) {
    errors.headers = 'Use each header name only once'
  }
  if (values.headers.some((header) => !header.name.trim() && header.value)) {
    errors.headers = 'Enter a name for every header'
  }
  checkInteger('concurrency', values.concurrency, 1, limits?.maxConcurrency)
  checkInteger(
    'requestTimeoutMs',
    values.requestTimeoutMs,
    limits?.minRequestTimeoutMs ?? 1,
    limits?.maxRequestTimeoutMs,
  )
  if (values.limitMode === 'duration') {
    checkInteger('durationSeconds', values.durationSeconds, 1, limits?.maxDurationSeconds)
  } else {
    checkInteger('totalRequests', values.totalRequests, 1, limits?.maxTotalRequests)
  }
  return errors

  function checkInteger(field: FormField, text: string, min: number, max = Number.MAX_SAFE_INTEGER) {
    const value = Number(text)
    if (!text.trim() || !Number.isInteger(value) || value < min || value > max) {
      errors[field] =
        max === Number.MAX_SAFE_INTEGER
          ? `Enter a whole number from ${min}`
          : `Enter a whole number from ${min} to ${max}`
    }
  }
}

export function toFormErrors(violations: FieldViolation[]): FormErrors {
  return Object.fromEntries(
    violations
      .filter((violation) => violation.field in EMPTY_FORM)
      .map((violation) => [violation.field, violation.message]),
  )
}

function isHttpUrl(text: string): boolean {
  const url = URL.parse(text)
  return url !== null && ['http:', 'https:'].includes(url.protocol)
}
