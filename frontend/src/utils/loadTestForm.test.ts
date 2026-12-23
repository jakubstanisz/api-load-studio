import { describe, expect, it } from 'vitest'
import {
  createHeaderRow,
  DEMO_FORM,
  EMPTY_FORM,
  toFormErrors,
  toFormValues,
  toRequest,
  validateForm,
} from './loadTestForm'

const LIMITS = {
  maxConcurrency: 100,
  maxDurationSeconds: 60,
  maxTotalRequests: 1000,
  minRequestTimeoutMs: 100,
  maxRequestTimeoutMs: 5000,
  maxBodyBytes: 10,
}

describe('validateForm', () => {
  it('accepts the demo test', () => {
    expect(validateForm(DEMO_FORM, LIMITS)).toEqual({})
  })

  it('reports missing and out-of-range values', () => {
    const errors = validateForm(
      { ...EMPTY_FORM, targetUrl: 'ftp://localhost', concurrency: '101', durationSeconds: '1.5' },
      LIMITS,
    )

    expect(Object.keys(errors).sort()).toEqual(['concurrency', 'durationSeconds', 'name', 'targetUrl'])
    expect(errors.concurrency).toBe('Enter a whole number from 1 to 100')
  })

  it('checks only the selected limit', () => {
    const values = { ...DEMO_FORM, limitMode: 'requests' as const, durationSeconds: '', totalRequests: '5' }

    expect(validateForm(values, LIMITS)).toEqual({})
  })

  it('rejects headers that differ only by case', () => {
    const headers = [createHeaderRow('X-Id', '1'), createHeaderRow('x-id', '2')]

    expect(validateForm({ ...DEMO_FORM, headers }, LIMITS).headers).toBe('Use each header name only once')
  })
})

describe('toRequest', () => {
  it('sends only the selected limit and named headers', () => {
    const headers = [createHeaderRow(' Accept ', 'text/html'), createHeaderRow()]

    const request = toRequest({ ...DEMO_FORM, headers, limitMode: 'requests', totalRequests: '50' })

    expect(request).toMatchObject({
      headers: { Accept: 'text/html' },
      totalRequests: 50,
      durationSeconds: null,
      body: null,
    })
  })

  it('restores the same request from a saved test', () => {
    const { name, ...profile } = toRequest({ ...DEMO_FORM, headers: [createHeaderRow('X-Id', '1')] })

    expect(toRequest(toFormValues(name, profile))).toEqual({ name, ...profile })
  })
})

it('keeps only violations of known form fields', () => {
  expect(
    toFormErrors([
      { field: 'targetUrl', message: 'host is not allowed' },
      { field: 'unknown', message: 'ignored' },
    ]),
  ).toEqual({ targetUrl: 'host is not allowed' })
})
