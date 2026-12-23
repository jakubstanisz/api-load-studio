import type { ReactNode } from 'react'

interface FieldProps {
  id: string
  label: string
  error?: string
  hint?: string
  children: ReactNode
}

export function FormField({ id, label, error, hint, children }: FieldProps) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-medium">
        {label}
      </label>
      {children}
      <FieldNote id={id} error={error} hint={hint} />
    </div>
  )
}

export function FieldNote({ id, error, hint }: Pick<FieldProps, 'id' | 'error' | 'hint'>) {
  if (error) {
    return (
      <p id={`${id}-note`} className="mt-1 text-sm text-critical">
        {error}
      </p>
    )
  }
  return hint ? (
    <p id={`${id}-note`} className="mt-1 text-sm text-muted">
      {hint}
    </p>
  ) : null
}
