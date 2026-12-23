import type { RunComparison } from '../types/run'
import { COMPARED_METRICS } from '../utils/comparison'
import { ComparedRunSummary } from './ComparedRunSummary'
import { MetricChange } from './MetricChange'

export function ComparisonCards({ baseline, candidate, metrics }: RunComparison) {
  return (
    <>
      <ul aria-label="Compared metrics" className="space-y-3">
        {COMPARED_METRICS.map((definition) => {
          const { key, label, format } = definition
          const metric = metrics[key]
          return (
            <li key={key} className="panel space-y-3 p-4">
              <div className="flex items-start justify-between gap-4">
                <h2 className="pt-1 text-sm font-medium">{label}</h2>
                <p className="numeric shrink-0 text-right">
                  <MetricChange metric={metric} definition={definition} />
                </p>
              </div>
              <dl className="grid grid-cols-2 gap-3">
                {[
                  { title: 'Baseline', value: metric.baseline },
                  { title: 'Compared run', value: metric.candidate },
                ].map(({ title, value }) => (
                  <div key={title}>
                    <dt className="text-sm text-muted">{title}</dt>
                    <dd className="numeric text-lg">{format(value)}</dd>
                  </div>
                ))}
              </dl>
            </li>
          )
        })}
      </ul>
      <div className="panel grid grid-cols-2 gap-4 p-4 text-sm">
        <div>
          <ComparedRunSummary title="Baseline" run={baseline} />
        </div>
        <div>
          <ComparedRunSummary title="Compared run" run={candidate} />
        </div>
      </div>
    </>
  )
}
