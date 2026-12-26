import type { MetricsTotals } from '../types/run'
import { formatLatency, formatLatencyTick } from '../utils/format'
import { createLogScale, type LogScale } from '../utils/logScale'

interface SpreadRun {
  title?: string
  totals: MetricsTotals
}

const POINTS = [
  { key: 'minUs', name: 'Fastest', note: 'the best response', color: '' },
  { key: 'p50Us', name: 'p50', note: 'half are faster', color: 'bg-p50' },
  { key: 'p95Us', name: 'p95', note: '1 in 20 is slower', color: 'bg-p95' },
  { key: 'p99Us', name: 'p99', note: '1 in 100 is slower', color: 'bg-p99' },
  { key: 'maxUs', name: 'Slowest', note: 'the worst response', color: 'bg-edge' },
] as const

const MAX_TICK_LABELS = 5

export function LatencySpread({ runs }: { runs: SpreadRun[] }) {
  const bounds = runs.flatMap(({ totals }) => [totals.minUs, totals.maxUs]).filter((value) => value !== null)
  if (bounds.length < runs.length * 2) {
    return null
  }
  const scale = createLogScale([Math.min(...bounds), Math.max(...bounds)])

  return (
    <section className="panel" aria-labelledby="latency-spread">
      <h2 id="latency-spread" className="mb-4">
        How response times spread
      </h2>
      <div className="space-y-8">
        {runs.map(({ title, totals }) => (
          <div key={title ?? 'run'}>
            {title ? <h3 className="mb-2 font-semibold">{title}</h3> : null}
            <Percentiles totals={totals} hasNotes={runs.length === 1} />
            <SpreadBar totals={totals} scale={scale} />
          </div>
        ))}
      </div>
    </section>
  )
}

function Percentiles({ totals, hasNotes }: { totals: MetricsTotals; hasNotes: boolean }) {
  return (
    <dl className="numeric mb-4 grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-5">
      {POINTS.map(({ key, name, note, color }) => (
        <div key={key}>
          <dt className="flex items-center gap-2">
            {color ? <span aria-hidden className={`size-3 rounded-xs ${color}`} /> : null}
            {name}
          </dt>
          <dd className="text-2xl leading-tight font-semibold">{formatLatency(totals[key])}</dd>
          {hasNotes ? <dd className="text-muted">{note}</dd> : null}
        </div>
      ))}
    </dl>
  )
}

function SpreadBar({ totals, scale }: { totals: MetricsTotals; scale: LogScale }) {
  const labelStep = Math.ceil(scale.ticks.length / MAX_TICK_LABELS)

  return (
    <div aria-hidden className="relative h-18">
      {scale.ticks.map((tick, index) => {
        const isLast = index === scale.ticks.length - 1
        return (
          <div
            key={tick}
            className={`absolute inset-y-0 border-line ${isLast ? 'border-r' : 'border-l'}`}
            style={isLast ? { right: 0 } : { left: `${scale.position(tick)}%` }}
          >
            {index % labelStep === 0 ? (
              <span
                className={`numeric absolute bottom-1 text-sm whitespace-nowrap text-muted ${isLast ? 'right-1.5' : 'left-1.5'}`}
              >
                {formatLatencyTick(tick)}
              </span>
            ) : null}
          </div>
        )
      })}
      {POINTS.slice(1).map(({ key, color }, index) => {
        const from = totals[POINTS[index]!.key]
        const to = totals[key]
        if (from === null || to === null) {
          return null
        }
        const start = scale.position(from)
        return (
          <div
            key={key}
            className={`absolute top-1 h-7 min-w-1 border-r-2 border-panel transition-all duration-500 motion-reduce:transition-none ${color}`}
            style={{ left: `${start}%`, width: `${scale.position(to) - start}%` }}
          />
        )
      })}
    </div>
  )
}
