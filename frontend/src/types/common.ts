export interface Page<T> {
  items: T[]
  page: number
  size: number
  totalItems: number
  totalPages: number
}

export interface FieldViolation {
  field: string
  message: string
}

export interface Settings {
  allowedTargetHosts: string[]
  limits: {
    maxConcurrency: number
    maxDurationSeconds: number
    maxTotalRequests: number
    minRequestTimeoutMs: number
    maxRequestTimeoutMs: number
    maxBodyBytes: number
  }
}
