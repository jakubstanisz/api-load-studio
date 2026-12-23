import { Link } from 'react-router'
import { useRun, useRuns } from '../hooks/useRuns'
import { formatDateTime } from '../utils/format'
import { ErrorMessage } from './ErrorMessage'
import { RunHeader } from './RunHeader'
import { RunResults } from './RunResults'

interface StartPanelProps {
  isStarting: boolean
  onRunDemo: () => void
}

const MEASUREMENTS = [
  {
    name: 'Requests per second',
    color: 'bg-throughput',
    description: 'How much traffic the API handles.',
  },
  {
    name: 'p50 latency',
    color: 'bg-p50',
    description: 'Half of the responses are at least this fast.',
  },
  {
    name: 'p95 latency',
    color: 'bg-p95',
    description: 'One response in 20 is slower than this.',
  },
  {
    name: 'p99 latency',
    color: 'bg-p99',
    description: 'One response in 100 is slower than this.',
  },
]

export function StartPanel({ isStarting, onRunDemo }: StartPanelProps) {
  const latestRuns = useRuns({ page: 0 }, 1)
  const latestRun = latestRuns.data?.items.find((run) => run.status !== 'RUNNING')

  return (
    <section aria-label="Test run" className="space-y-6">
      <div className="panel flex flex-wrap items-center justify-between gap-x-8 gap-y-5 p-6">
        <div className="max-w-prose">
          <h2 className="text-xl font-semibold">No test is running</h2>
          <p className="mt-1 text-muted">
            Fill in the form to test your own API, or run the demo: 20 users call a built-in endpoint for 30
            seconds.
          </p>
        </div>
        <button type="button" className="btn btn-primary" disabled={isStarting} onClick={onRunDemo}>
          Run the demo
        </button>
      </div>
      {latestRuns.isError && (
        <ErrorMessage error={latestRuns.error} onRetry={() => void latestRuns.refetch()} />
      )}
      {latestRun && <LatestRun runId={latestRun.id} />}
      {latestRuns.data?.items.length === 0 && <MeasurementGuide />}
    </section>
  )
}

function LatestRun({ runId }: { runId: string }) {
  const details = useRun(runId)

  if (details.isPending) {
    return <p className="text-muted">Loading the latest run…</p>
  }
  if (details.isError) {
    return <ErrorMessage error={details.error} onRetry={() => void details.refetch()} />
  }
  const { run, samples } = details.data
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted">Latest run, started {formatDateTime(run.startedAt)}</p>
      <RunHeader
        run={run}
        actions={
          <Link to={`/runs/${run.id}`} className="btn btn-secondary">
            Open details
          </Link>
        }
      />
      <RunResults run={run} samples={samples} />
    </div>
  )
}

function MeasurementGuide() {
  return (
    <div className="panel p-6">
      <h3 className="font-semibold">What you will see every second</h3>
      <dl className="mt-4 grid gap-x-8 gap-y-5 sm:grid-cols-2">
        {MEASUREMENTS.map(({ name, color, description }) => (
          <div key={name}>
            <dt className="flex items-center gap-2 font-medium">
              <span aria-hidden className={`h-3.5 w-1.5 rounded-full ${color}`} />
              {name}
            </dt>
            <dd className="mt-0.5 text-sm text-muted">{description}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
