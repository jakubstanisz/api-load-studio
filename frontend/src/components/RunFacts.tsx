import type { Run } from '../types/run'
import { formatCount, formatLatency, formatPercent } from '../utils/format'
import { listOutcomes } from '../utils/outcomes'
import { FactTable } from './FactTable'

export function RunFacts({ run }: { run: Run }) {
  const { profile, totals } = run
  const outcomes = listOutcomes(totals)
  const outcomeCount = outcomes.reduce((sum, { count }) => sum + count, 0)
  const headers = Object.entries(profile.headers)

  return (
    <div className="grid gap-x-12 gap-y-10 md:grid-cols-2 lg:grid-cols-3">
      <FactTable
        title="Response time"
        facts={[
          { label: 'Fastest', value: formatLatency(totals.minUs) },
          { label: 'p50, half are faster', value: formatLatency(totals.p50Us) },
          { label: 'p95, 1 in 20 is slower', value: formatLatency(totals.p95Us) },
          { label: 'p99, 1 in 100 is slower', value: formatLatency(totals.p99Us) },
          { label: 'Slowest', value: formatLatency(totals.maxUs) },
        ]}
      />
      <FactTable
        title="Responses"
        facts={outcomes.map(({ label, count, isFailure }) => ({
          label,
          value: formatCount(count),
          note: formatPercent(count / outcomeCount),
          isFailure,
        }))}
      >
        {outcomes.length === 0 ? <p className="text-muted">No responses yet.</p> : null}
      </FactTable>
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
