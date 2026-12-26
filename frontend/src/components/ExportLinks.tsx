import { runExportUrl } from '../api/runs'
import type { ExportFormat, Run } from '../types/run'

const FORMATS: ExportFormat[] = ['csv', 'json']

export function ExportLinks({ run }: { run: Run }) {
  return FORMATS.map((format) => (
    <a
      key={format}
      href={runExportUrl(run.id, format)}
      download
      className="btn btn-secondary"
      aria-label={`Export ${run.name} as ${format.toUpperCase()}`}
    >
      Export {format.toUpperCase()}
    </a>
  ))
}
