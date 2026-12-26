import type { ReactNode } from 'react'

interface ErrorMessageProps {
  error: Error
  onRetry?: () => void
  children?: ReactNode
}

export function ErrorMessage({ error, onRetry, children }: ErrorMessageProps) {
  return (
    <div role="alert" className="rounded-md border-l-4 border-failure bg-failure/12 px-4 py-3">
      <p>{error.message}</p>
      {children}
      {onRetry ? (
        <button type="button" className="btn btn-secondary mt-3" onClick={onRetry}>
          Try again
        </button>
      ) : null}
    </div>
  )
}
