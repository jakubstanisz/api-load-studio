import { createHeaderRow, type HeaderRow } from '../utils/loadTestForm'
import { FieldNote } from './FormField'

interface HeadersEditorProps {
  headers: HeaderRow[]
  error?: string
  onChange: (headers: HeaderRow[]) => void
}

export function HeadersEditor({ headers, error, onChange }: HeadersEditorProps) {
  const update = (id: string, change: Partial<HeaderRow>) =>
    onChange(headers.map((header) => (header.id === id ? { ...header, ...change } : header)))

  return (
    <fieldset>
      <legend className="mb-1 text-sm font-medium">Headers</legend>
      <div className="space-y-2">
        {headers.map((header, index) => (
          <div key={header.id} className="flex gap-2">
            <input
              className="field"
              aria-label={`Header ${index + 1} name`}
              placeholder="Name"
              value={header.name}
              onChange={(event) => update(header.id, { name: event.target.value })}
            />
            <input
              className="field"
              aria-label={`Header ${index + 1} value`}
              placeholder="Value"
              value={header.value}
              onChange={(event) => update(header.id, { value: event.target.value })}
            />
            <button
              type="button"
              className="btn btn-secondary"
              aria-label={`Remove header ${index + 1}`}
              onClick={() => onChange(headers.filter((other) => other.id !== header.id))}
            >
              ×
            </button>
          </div>
        ))}
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => onChange([...headers, createHeaderRow()])}
        >
          Add header
        </button>
      </div>
      <FieldNote id="headers" error={error} />
    </fieldset>
  )
}
