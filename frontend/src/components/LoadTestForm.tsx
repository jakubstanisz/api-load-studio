import { useRef, useState, type SubmitEvent } from 'react'
import { flushSync } from 'react-dom'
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
import { FormField } from './FormField'
import { HeadersEditor } from './HeadersEditor'
import { StartRunError } from './StartRunError'

export type FormAction = 'save' | 'run'

interface LoadTestFormProps {
  initialValues: LoadTestFormValues
  settings?: Settings
  canFillDemo: boolean
  isPending: boolean
  error: Error | null
  onSubmit: (request: LoadTestRequest, action: FormAction) => void
}

type TextField = 'name' | 'targetUrl' | 'body'
type NumberField = 'concurrency' | 'requestTimeoutMs' | 'durationSeconds' | 'totalRequests'

const LIMIT_MODES: { value: LimitMode; label: string }[] = [
  { value: 'duration', label: 'After a set time' },
  { value: 'requests', label: 'After a number of requests' },
]

export function LoadTestForm({
  initialValues,
  settings,
  canFillDemo,
  isPending,
  error,
  onSubmit,
}: LoadTestFormProps) {
  const formRef = useRef<HTMLFormElement>(null)
  const [values, setValues] = useState(initialValues)
  const [clientErrors, setClientErrors] = useState<FormErrors>({})
  const [isRequestOpen, setIsRequestOpen] = useState(initialValues.headers.length > 0 || initialValues.body !== '')

  const serverErrors = error instanceof ApiError ? toFormErrors(error.violations) : {}
  const errors: FormErrors = { ...serverErrors, ...clientErrors }
  const isShownAtField = Object.keys(serverErrors).length > 0
  const hasHiddenError = Boolean(errors.headers ?? errors.body)

  const update = (change: Partial<LoadTestFormValues>) => setValues((current) => ({ ...current, ...change }))

  const submit = (action: FormAction) => {
    const validationErrors = validateForm(values, settings?.limits)
    flushSync(() => setClientErrors(validationErrors))
    if (Object.keys(validationErrors).length === 0) {
      onSubmit(toRequest(values), action)
    } else {
      formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
    }
  }

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    submit('run')
  }

  const fillDemo = () => {
    setValues(DEMO_FORM)
    setClientErrors({})
  }

  const inputProps = (field: TextField | NumberField) => ({
    id: field,
    className: 'field',
    value: values[field],
    'aria-invalid': Boolean(errors[field]),
    'aria-describedby': `${field}-note`,
    onChange: (event: { target: { value: string } }) => update({ [field]: event.target.value }),
  })

  const numberProps = (field: NumberField) => ({ ...inputProps(field), inputMode: 'numeric' as const })

  return (
    <form ref={formRef} noValidate onSubmit={handleSubmit} className="max-w-2xl space-y-6">
      {canFillDemo ? (
        <p>
          Want to try it first?{' '}
          <button type="button" className="link" onClick={fillDemo}>
            Fill in the demo test
          </button>
        </p>
      ) : null}

      <FormField id="name" label="Name" error={errors.name}>
        <input {...inputProps('name')} maxLength={120} placeholder="Checkout under peak load" />
      </FormField>

      <FormField
        id="targetUrl"
        label="Target URL"
        error={errors.targetUrl}
        hint={settings ? `Allowed hosts: ${settings.allowedTargetHosts.join(', ')}` : undefined}
      >
        <div className="flex gap-2 max-sm:flex-col">
          <select
            aria-label="HTTP method"
            className="field shrink-0 sm:w-32"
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

      <details
        open={isRequestOpen || hasHiddenError}
        onToggle={(event) => setIsRequestOpen(event.currentTarget.open)}
      >
        <summary className="w-fit font-semibold">Headers and body</summary>
        <div className="mt-4 space-y-6">
          <HeadersEditor headers={values.headers} error={errors.headers} onChange={(headers) => update({ headers })} />
          <FormField id="body" label="Request body" error={errors.body}>
            <textarea {...inputProps('body')} rows={5} />
          </FormField>
        </div>
      </details>

      <div className="grid gap-x-4 gap-y-6 sm:grid-cols-2">
        <FormField
          id="concurrency"
          label="Virtual users"
          error={errors.concurrency}
          hint="Each user waits for a response before sending the next request."
        >
          <input {...numberProps('concurrency')} />
        </FormField>
        <FormField
          id="requestTimeoutMs"
          label="Request timeout (ms)"
          error={errors.requestTimeoutMs}
          hint="Slower requests count as failed."
        >
          <input {...numberProps('requestTimeoutMs')} />
        </FormField>
      </div>

      <fieldset>
        <legend className="mb-2 font-semibold">Stop the test</legend>
        <div className="mb-4 flex flex-wrap gap-x-6 gap-y-2">
          {LIMIT_MODES.map(({ value, label }) => (
            <label key={value} className="flex items-center gap-2">
              <input
                type="radio"
                name="limitMode"
                className="size-4.5 accent-accent"
                checked={values.limitMode === value}
                onChange={() => update({ limitMode: value })}
              />
              {label}
            </label>
          ))}
        </div>
        <div className="sm:w-1/2 sm:pr-2">
          {values.limitMode === 'duration' ? (
            <FormField id="durationSeconds" label="Duration (seconds)" error={errors.durationSeconds}>
              <input {...numberProps('durationSeconds')} />
            </FormField>
          ) : (
            <FormField id="totalRequests" label="Total requests" error={errors.totalRequests}>
              <input {...numberProps('totalRequests')} />
            </FormField>
          )}
        </div>
      </fieldset>

      {error && !isShownAtField ? <StartRunError error={error} /> : null}

      <div className="flex flex-wrap gap-2">
        <button type="submit" className="btn btn-primary" disabled={isPending}>
          Save and run
        </button>
        <button type="button" className="btn btn-secondary" disabled={isPending} onClick={() => submit('save')}>
          Save
        </button>
      </div>
    </form>
  )
}
