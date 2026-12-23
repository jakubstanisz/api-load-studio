import type { RunComparison } from '../types/run'
import { COMPARED_METRICS } from '../utils/comparison'
import { ComparedRunSummary } from './ComparedRunSummary'
import { MetricChange } from './MetricChange'

export function ComparisonTable({ baseline, candidate, metrics }: RunComparison) {
  return (
    <div className="panel relative overflow-x-auto">
      <table className="w-full min-w-[44rem] text-left">
        <thead className="border-b border-line align-top text-sm">
          <tr>
            <th scope="col" className="px-5 py-4 font-medium text-muted">Metric</th>
            <th scope="col" className="px-3 py-4 font-normal">
              <ComparedRunSummary title="Baseline" run={baseline} />
            </th>
            <th scope="col" className="px-3 py-4 font-normal">
              <ComparedRunSummary title="Compared run" run={candidate} />
            </th>
            <th scope="col" className="px-5 py-4 font-medium text-muted">Change</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {COMPARED_METRICS.map((definition) => {
            const { key, label, format } = definition
            const metric = metrics[key]
            return (
              <tr key={key}>
                <th scope="row" className="px-5 py-3 text-sm font-medium">{label}</th>
                <td className="numeric px-3 py-3 text-xl">{format(metric.baseline)}</td>
                <td className="numeric px-3 py-3 text-xl">{format(metric.candidate)}</td>
                <td className="numeric px-5 py-3">
                  <MetricChange metric={metric} definition={definition} />
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
