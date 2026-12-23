import { Link } from 'react-router'
import type { Run } from '../types/run'
import { describeLoad, formatDateTime } from '../utils/format'
import { RunStatusBadge } from './RunStatusBadge'

export function ComparedRunSummary({ title, run }: { title: string; run: Run }) {
  return (
    <>
      <span className="block text-muted">{title}</span>
      <Link to={`/runs/${run.id}`} className="font-semibold wrap-anywhere hover:underline">
        {run.name}
      </Link>
      <span className="block text-muted">{formatDateTime(run.startedAt)}</span>
      <span className="block text-muted">{describeLoad(run.profile)}</span>
      <RunStatusBadge status={run.status} />
    </>
  )
}
