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
    <fieldset aria-describedby={error ? 'headers-note' : undefined}>
      <legend className="mb-1 font-semibold">Headers</legend>
      <div className="space-y-3">
        {headers.map((header, index) => (
          <div key={header.id} className="grid grid-cols-[1fr_auto] gap-2 sm:grid-cols-[2fr_3fr_auto]">
            <input
              className="field max-sm:col-span-2"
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
              Remove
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
