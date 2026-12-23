import { useState, type SubmitEvent } from 'react'
import { ApiError } from '../api/client'
import type { Settings } from '../types/common'
import { HTTP_METHODS, type HttpMethod, type LoadTestRequest } from '../types/loadTest'
import {
  DEMO_FORM,
  toFormErrors,
  toRequest,
  validateForm,
  type FormErrors,
  type LimitMode,
  type LoadTestFormValues,
} from '../utils/loadTestForm'
import { ErrorMessage } from './ErrorMessage'
import { FormField } from './FormField'
import { HeadersEditor } from './HeadersEditor'

export type FormAction = 'save' | 'run'

interface LoadTestFormProps {
  initialValues: LoadTestFormValues
  settings?: Settings
  isEditing: boolean
  isPending: boolean
  isRunActive: boolean
  error: Error | null
  onSubmit: (request: LoadTestRequest, action: FormAction) => void
  onReset: () => void
}

const LIMIT_MODES: { value: LimitMode; label: string }[] = [
  { value: 'duration', label: 'After a set time' },
  { value: 'requests', label: 'After a number of requests' },
]

export function LoadTestForm({
  initialValues,
  settings,
  isEditing,
  isPending,
  isRunActive,
  error,
  onSubmit,
  onReset,
}: LoadTestFormProps) {
  const [values, setValues] = useState(initialValues)
  const [clientErrors, setClientErrors] = useState<FormErrors>({})

  const serverErrors = error instanceof ApiError ? toFormErrors(error.violations) : {}
  const errors: FormErrors = { ...serverErrors, ...clientErrors }
  const hasFieldErrorFromServer = Object.keys(serverErrors).length > 0

  const update = (change: Partial<LoadTestFormValues>) => setValues((current) => ({ ...current, ...change }))

  const submit = (action: FormAction) => {
    const validationErrors = validateForm(values, settings?.limits)
    setClientErrors(validationErrors)
    if (Object.keys(validationErrors).length === 0) {
      onSubmit(toRequest(values), action)
    }
  }

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    submit('run')
  }

  const inputProps = (field: 'name' | 'targetUrl' | 'body' | NumberField) => ({
    id: field,
    className: 'field',
    value: values[field],
    'aria-invalid': Boolean(errors[field]),
    'aria-describedby': `${field}-note`,
    onChange: (event: { target: { value: string } }) => update({ [field]: event.target.value }),
  })

  const numberProps = (field: NumberField) => ({ ...inputProps(field), inputMode: 'numeric' as const })

  return (
    <form noValidate onSubmit={handleSubmit} className="panel space-y-4 p-5">
      <div className="flex items-start justify-between gap-3">
        <h1 className="text-xl font-semibold">{isEditing ? 'Edit test' : 'New test'}</h1>
        <div className="flex gap-2">
          {isEditing && (
            <button type="button" className="btn btn-secondary" onClick={onReset}>
              Start new
            </button>
          )}
          {!isEditing && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                setValues(DEMO_FORM)
                setClientErrors({})
              }}
            >
              Fill with demo
            </button>
          )}
        </div>
      </div>

      <FormField id="name" label="Name" error={errors.name}>
        <input {...inputProps('name')} maxLength={120} placeholder="Checkout under peak load" />
      </FormField>

      <FormField
        id="targetUrl"
        label="Target URL"
        error={errors.targetUrl}
        hint={settings && `Allowed hosts: ${settings.allowedTargetHosts.join(', ')}`}
      >
        <div className="flex gap-2">
          <select
            aria-label="HTTP method"
            className="field w-28 shrink-0"
            value={values.httpMethod}
            onChange={(event) => update({ httpMethod: event.target.value as HttpMethod })}
          >
            {HTTP_METHODS.map((method) => (
              <option key={method}>{method}</option>
            ))}
          </select>
          <input {...inputProps('targetUrl')} type="url" maxLength={2048} placeholder="http://localhost:8080/" />
        </div>
      </FormField>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id="concurrency" label="Virtual users" error={errors.concurrency}>
          <input {...numberProps('concurrency')} />
        </FormField>
        <FormField id="requestTimeoutMs" label="Request timeout (ms)" error={errors.requestTimeoutMs}>
          <input {...numberProps('requestTimeoutMs')} />
        </FormField>
      </div>

      <fieldset>
        <legend className="mb-1 text-sm font-medium">Stop the test</legend>
        <div className="mb-3 flex flex-wrap gap-x-5 gap-y-2 text-sm">
          {LIMIT_MODES.map(({ value, label }) => (
            <label key={value} className="flex items-center gap-2">
              <input
                type="radio"
                name="limitMode"
                className="accent-accent"
                checked={values.limitMode === value}
                onChange={() => update({ limitMode: value })}
              />
              {label}
            </label>
          ))}
        </div>
        {values.limitMode === 'duration' ? (
          <FormField id="durationSeconds" label="Duration (seconds)" error={errors.durationSeconds}>
            <input {...numberProps('durationSeconds')} />
          </FormField>
        ) : (
          <FormField id="totalRequests" label="Total requests" error={errors.totalRequests}>
            <input {...numberProps('totalRequests')} />
          </FormField>
        )}
      </fieldset>

      <HeadersEditor
        headers={values.headers}
        error={errors.headers}
        onChange={(headers) => update({ headers })}
      />

      <FormField id="body" label="Request body" error={errors.body}>
        <textarea {...inputProps('body')} rows={3} placeholder="Optional" />
      </FormField>

      {error && !hasFieldErrorFromServer && <ErrorMessage error={error} />}

      <div className="flex flex-wrap gap-2">
        <button type="submit" className="btn btn-primary" disabled={isPending || isRunActive}>
          Save and run
        </button>
        <button type="button" className="btn btn-secondary" disabled={isPending} onClick={() => submit('save')}>
          Save
        </button>
      </div>
      {isRunActive && <p className="text-sm text-muted">Wait for the active run to finish, or cancel it.</p>}
    </form>
  )
}

type NumberField = 'concurrency' | 'requestTimeoutMs' | 'durationSeconds' | 'totalRequests'
