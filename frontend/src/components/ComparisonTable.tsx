import { Link } from 'react-router'
import type { Run, RunComparison } from '../types/run'
import { COMPARED_METRICS, describeChange, judge, type Verdict } from '../utils/comparison'
import { describeLoad, formatDateTime } from '../utils/format'

const VERDICTS: Record<Verdict, { label?: string; className: string }> = {
  better: { label: 'Better', className: 'font-semibold text-improvement' },
  worse: { label: 'Worse', className: 'font-semibold text-failure' },
  same: { className: 'text-muted' },
  unknown: { className: 'text-muted' },
}

export function ComparisonTable({ metrics }: Pick<RunComparison, 'metrics'>) {
  return (
    <table className="numeric w-full text-right">
      <thead>
        <tr className="align-bottom">
          <td />
          <th scope="col" className="pb-2 pl-3 font-semibold">
            Baseline
          </th>
          <th scope="col" className="pb-2 pl-3 font-semibold">
            Compared
          </th>
          <th scope="col" className="pb-2 pl-3 font-semibold max-sm:hidden">
            Change
          </th>
        </tr>
      </thead>
      <tbody>
        {COMPARED_METRICS.map((definition) => {
          const { key, label, isHigherBetter, format } = definition
          const metric = metrics[key]
          const verdict = VERDICTS[judge(metric, isHigherBetter)]
          const change = (
            <span className={verdict.className}>
              {describeChange(metric, definition)}
              {verdict.label ? <span className="sr-only">, {verdict.label.toLowerCase()}</span> : null}
            </span>
          )
          return (
            <tr key={key} className="border-t border-line align-baseline">
              <th scope="row" className="py-2.5 text-left font-normal">
                {label}
                <span className="block sm:hidden">{change}</span>
              </th>
              <td className="py-2.5 pl-3 text-lg whitespace-nowrap">{format(metric.baseline)}</td>
              <td className="py-2.5 pl-3 text-lg whitespace-nowrap">{format(metric.candidate)}</td>
              <td className="py-2.5 pl-3 whitespace-nowrap max-sm:hidden">{change}</td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}

export function ComparedRuns({ baseline, candidate }: Pick<RunComparison, 'baseline' | 'candidate'>) {
  return (
    <div className="grid gap-x-12 gap-y-6 md:grid-cols-2">
      <ComparedRun title="Baseline" run={baseline} />
      <ComparedRun title="Compared run" run={candidate} />
    </div>
  )
}

function ComparedRun({ title, run }: { title: string; run: Run }) {
  return (
    <section className="min-w-0">
      <h2>{title}</h2>
      <p className="mt-1">
        <Link to={`/runs/${run.id}`} className="link font-semibold wrap-anywhere">
          {run.name}
        </Link>
      </p>
      <p className="wrap-anywhere text-muted">
        {run.profile.httpMethod} {run.profile.targetUrl}
      </p>
      <p className="numeric text-muted">
        {describeLoad(run.profile)}, {formatDateTime(run.startedAt)}
      </p>
      {run.status === 'COMPLETED' ? null : (
        <p className="text-warning">
          {run.status === 'FAILED' ? 'This run was interrupted by a failure.' : 'This run was cancelled.'}
        </p>
      )}
    </section>
  )
}
