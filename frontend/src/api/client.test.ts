import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { server } from '../test/server'
import { ApiError, buildUrl, request } from './client'

const URL = '*/api/example'

describe('request', () => {
  it('sends and parses JSON', async () => {
    server.use(http.post(URL, async ({ request: received }) => HttpResponse.json(await received.json())))

    await expect(request('POST', '/api/example', { name: 'Orders' })).resolves.toEqual({ name: 'Orders' })
  })

  it('accepts empty responses', async () => {
    server.use(http.delete(URL, () => new HttpResponse(null, { status: 204 })))

    await expect(request('DELETE', '/api/example')).resolves.toBeUndefined()
  })

  it('exposes problem details', async () => {
    const violations = [{ field: 'targetUrl', message: 'must be a valid URL' }]
    server.use(
      http.get(URL, () =>
        HttpResponse.json({ detail: 'Request validation failed', errors: violations }, { status: 400 }),
      ),
    )

    await expect(request('GET', '/api/example')).rejects.toMatchObject({
      status: 400,
      message: 'Request validation failed',
      violations,
    })
  })

  it('describes errors without a JSON body', async () => {
    server.use(http.get(URL, () => new HttpResponse('<html>Bad gateway</html>', { status: 502 })))

    await expect(request('GET', '/api/example')).rejects.toThrow('The server responded with status 502.')
  })

  it('describes an unreachable server', async () => {
    server.use(http.get(URL, () => HttpResponse.error()))

    const error = await request('GET', '/api/example').catch((reason: unknown) => reason)

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ status: 0 })
  })
})

describe('buildUrl', () => {
  it('skips empty parameters and encodes the rest', () => {
    expect(buildUrl('/runs', { search: 'a&b', status: undefined, name: '', page: 0 })).toBe(
      '/api/runs?search=a%26b&page=0',
    )
  })
})
