import type { Run } from '../types/run'
import { formatCount, formatDateTime, MISSING_VALUE } from '../utils/format'

export function RunConfiguration({ run }: { run: Run }) {
  const { profile } = run
  const headers = Object.entries(profile.headers)
  const facts = [
    ['Started', formatDateTime(run.startedAt)],
    ['Finished', run.finishedAt ? formatDateTime(run.finishedAt) : MISSING_VALUE],
    ['Virtual users', formatCount(profile.concurrency)],
    ['Request timeout', `${formatCount(profile.requestTimeoutMs)} ms`],
  ]

  return (
    <section aria-labelledby="configuration" className="panel p-5">
      <h2 id="configuration" className="mb-3 font-semibold">
        Configuration
      </h2>
      <dl className="grid gap-4 text-sm sm:grid-cols-2 xl:grid-cols-4">
        {facts.map(([label, value]) => (
          <div key={label}>
            <dt className="text-muted">{label}</dt>
            <dd className="numeric">{value}</dd>
          </div>
        ))}
        {headers.length > 0 && (
          <div className="sm:col-span-2">
            <dt className="text-muted">Headers</dt>
            {headers.map(([name, value]) => (
              <dd key={name} className="break-all">
                {name}: {value}
              </dd>
            ))}
          </div>
        )}
        {profile.body && (
          <div className="sm:col-span-2">
            <dt className="text-muted">Request body</dt>
            <dd>
              <pre className="mt-1 max-h-48 overflow-auto rounded-md bg-base p-3 text-xs whitespace-pre-wrap">
                {profile.body}
              </pre>
            </dd>
          </div>
        )}
      </dl>
    </section>
  )
}
