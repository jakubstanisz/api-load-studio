export const HTTP_METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS'] as const

export type HttpMethod = (typeof HTTP_METHODS)[number]

export interface LoadProfile {
  targetUrl: string
  httpMethod: HttpMethod
  headers: Record<string, string>
  body: string | null
  concurrency: number
  requestTimeoutMs: number
  durationSeconds: number | null
  totalRequests: number | null
}

export interface LoadTestRequest extends LoadProfile {
  name: string
}

export interface LoadTest extends LoadTestRequest {
  id: string
  createdAt: string
  updatedAt: string
}
