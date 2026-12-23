import type { FieldViolation } from '../types/common'

interface ProblemDetail {
  detail?: string
  title?: string
  errors?: FieldViolation[]
}

export class ApiError extends Error {
  readonly status: number
  readonly violations: FieldViolation[]

  constructor(status: number, message: string, violations: FieldViolation[] = []) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.violations = violations
  }
}

export type QueryParams = Record<string, string | number | undefined>

export function buildUrl(path: string, params: QueryParams = {}): string {
  const query = new URLSearchParams()
  Object.entries(params).forEach(([name, value]) => {
    if (value !== undefined && value !== '') {
      query.set(name, String(value))
    }
  })
  const queryString = query.toString()
  return queryString ? `/api${path}?${queryString}` : `/api${path}`
}

export async function request<T>(method: string, url: string, body?: unknown): Promise<T> {
  const response = await send(method, url, body)
  if (!response.ok) {
    throw await toApiError(response)
  }
  const text = await response.text()
  return (text ? JSON.parse(text) : undefined) as T
}

async function send(method: string, url: string, body?: unknown): Promise<Response> {
  try {
    return await fetch(url, {
      method,
      headers: body === undefined ? {} : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new ApiError(0, 'The server cannot be reached. Check that the backend is running.')
  }
}

async function toApiError(response: Response): Promise<ApiError> {
  const problem = await readProblem(response)
  const message =
    problem.detail ?? problem.title ?? `The server responded with status ${response.status}.`
  return new ApiError(response.status, message, problem.errors)
}

async function readProblem(response: Response): Promise<ProblemDetail> {
  try {
    return (await response.json()) as ProblemDetail
  } catch {
    return {}
  }
}
