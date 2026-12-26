import type { Page, Settings } from '../types/common'
import type { LoadTest, LoadTestRequest } from '../types/loadTest'
import { buildUrl, request } from './client'

export function fetchSettings(): Promise<Settings> {
  return request('GET', buildUrl('/settings'))
}

export function fetchLoadTests(page: number, size: number): Promise<Page<LoadTest>> {
  return request('GET', buildUrl('/load-tests', { page, size }))
}

export function saveLoadTest(payload: LoadTestRequest, id?: string): Promise<LoadTest> {
  return id
    ? request('PUT', buildUrl(`/load-tests/${id}`), payload)
    : request('POST', buildUrl('/load-tests'), payload)
}

export function deleteLoadTest(id: string): Promise<void> {
  return request('DELETE', buildUrl(`/load-tests/${id}`))
}

export function fetchLoadTest(id: string): Promise<LoadTest> {
  return request('GET', buildUrl(`/load-tests/${id}`))
}
