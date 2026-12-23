import type { MetricsTotals } from '../types/run'
import { formatLatency, formatLatencyTick } from '../utils/format'
import { createLogScale } from '../utils/logScale'

export type RulerLatencies = Pick<MetricsTotals, 'minUs' | 'p50Us' | 'p95Us' | 'p99Us' | 'maxUs'>

interface LatencyRulerProps {
  latencies: RulerLatencies
  domain?: [number, number]
  label?: string
}

const MARKERS = [
  { key: 'p50Us', name: 'p50', style: 'top-0.5 h-7.5 bg-p50' },
  { key: 'p95Us', name: 'p95', style: 'top-0.5 h-3.5 bg-p95' },
  { key: 'p99Us', name: 'p99', style: 'top-4.5 h-3.5 bg-p99' },
] as const

const MAX_LABELS = 5

export function LatencyRuler({ latencies, domain, label = 'Latency spread' }: LatencyRulerProps) {
  const { minUs, maxUs } = latencies
  if (minUs === null || maxUs === null) {
    return null
  }
  const scale = createLogScale(domain ?? [minUs, maxUs])
  const start = scale.position(minUs)
  const description = MARKERS.map(({ key, name }) => `${name} ${formatLatency(latencies[key])}`).join(', ')

  return (
    <div
      role="img"
      aria-label={`${label}: from ${formatLatency(minUs)} to ${formatLatency(maxUs)}, ${description}`}
      className="relative h-14"
    >
      {scale.ticks.map((tick, index) => (
        <div
          key={tick}
          className="absolute inset-y-0 border-l border-line"
          style={{ left: `${scale.position(tick)}%` }}
        >
          <span
            className={`numeric absolute bottom-0 text-xs whitespace-nowrap text-muted ${
              index === scale.ticks.length - 1 ? 'right-1.5' : 'left-1.5'
            } ${hasRoomForLabel(index, scale.ticks.length) ? '' : 'hidden'}`}
          >
            {formatLatencyTick(tick)}
          </span>
        </div>
      ))}
      <div
        className="absolute top-3.5 h-1.5 rounded-full bg-muted/40 transition-all duration-500 motion-reduce:transition-none"
        style={{ left: `${start}%`, width: `${scale.position(maxUs) - start}%` }}
      />
      {MARKERS.map(({ key, name, style }) => {
        const value = latencies[key]
        return value === null ? null : (
          <div
            key={key}
            title={`${name}: ${formatLatency(value)}`}
            className={`absolute w-1.5 -translate-x-1/2 rounded-full ring-2 ring-panel transition-all duration-500 motion-reduce:transition-none ${style}`}
            style={{ left: `${scale.position(value)}%` }}
          />
        )
      })}
    </div>
  )
}

function hasRoomForLabel(index: number, tickCount: number): boolean {
  return tickCount <= MAX_LABELS || index % Math.ceil(tickCount / MAX_LABELS) === 0
}
