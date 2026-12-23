import type { MetricsSample } from '../types/run'
import { formatCount, formatLatency, formatRate, formatSeconds } from '../utils/format'

const COLUMNS: { label: string; render: (sample: MetricsSample) => string }[] = [
  { label: 'Time', render: (sample) => formatSeconds(sample.elapsedMs) },
  { label: 'Requests', render: (sample) => formatCount(sample.requestCount) },
  { label: 'Failed', render: (sample) => formatCount(sample.errorCount) },
  { label: 'Requests/s', render: (sample) => formatRate(sample.rps) },
  { label: 'p50', render: (sample) => formatLatency(sample.p50Us) },
  { label: 'p95', render: (sample) => formatLatency(sample.p95Us) },
  { label: 'p99', render: (sample) => formatLatency(sample.p99Us) },
  { label: 'Slowest', render: (sample) => formatLatency(sample.maxUs) },
]

export function SamplesTable({ samples }: { samples: MetricsSample[] }) {
  return (
    <details className="panel p-5">
      <summary className="font-semibold">Values for each second</summary>
      <div className="mt-3 max-h-96 overflow-auto">
        <table className="numeric w-full text-right text-sm">
          <thead className="sticky top-0 bg-panel text-muted">
            <tr>
              {COLUMNS.map(({ label }) => (
                <th key={label} scope="col" className="px-3 py-2 font-medium first:pl-0 first:text-left">
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {samples.map((sample) => (
              <tr key={sample.sequence}>
                {COLUMNS.map(({ label, render }) => (
                  <td key={label} className="px-3 py-2 whitespace-nowrap first:pl-0 first:text-left">
                    {render(sample)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  )
}
