import type { Run } from '../types/run'
import { formatCount } from '../utils/format'
import { FactTable } from './FactTable'
import { Responses } from './Responses'

export function RunFacts({ run }: { run: Run }) {
  const { profile, totals } = run
  const headers = Object.entries(profile.headers)

  return (
    <div className="grid gap-x-12 gap-y-10 md:grid-cols-2">
      <Responses totals={totals} />
      <FactTable
        title="Test setup"
        facts={[
          { label: 'Virtual users', value: formatCount(profile.concurrency) },
          profile.totalRequests === null
            ? { label: 'Duration', value: `${formatCount(profile.durationSeconds ?? 0)} s` }
            : { label: 'Requests to send', value: formatCount(profile.totalRequests) },
          { label: 'Request timeout', value: `${formatCount(profile.requestTimeoutMs)} ms` },
          ...headers.map(([name, value]) => ({ label: name, value })),
        ]}
      >
        {profile.body ? (
          <details className="border-t border-line py-1.5">
            <summary>Request body</summary>
            <pre className="mt-2 max-h-64 overflow-auto bg-paper p-3 text-sm whitespace-pre-wrap">{profile.body}</pre>
          </details>
        ) : null}
      </FactTable>
    </div>
  )
}
