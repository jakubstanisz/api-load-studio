import { Fragment, useId, type CSSProperties } from 'react'
import { Area, Bar, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { createTimeAxis, createValueAxis, type ChartAxis } from '../utils/chart'
import { ChartReveal } from './ChartReveal'

export interface ChartSeries {
  name: string
  color: string
  isDashed?: boolean
  shape?: 'line' | 'area' | 'band' | 'bar'
}

export interface ChartRow {
  seconds: number
  values: (number | null)[]
}

export interface ChartTrack {
  title: string
  rows: ChartRow[]
  series: ChartSeries[]
  height?: 'short' | 'medium' | 'tall'
  formatValue: (value: number) => string
  formatAxis: (value: number) => string
}

interface StripChartProps {
  label: string
  tracks: ChartTrack[]
  expectedSeconds?: number
  isLive?: boolean
}

const HEIGHTS = { short: 'h-24', medium: 'h-42', tall: 'h-64' }
const SYNC_ID = 'strip-chart'
const DASH_PATTERN = '6 4'
const AXIS_TEXT = { fill: 'var(--color-muted)', fontSize: 14 }

export function StripChart({ label, tracks, expectedSeconds = 0, isLive = false }: StripChartProps) {
  const lastSecond = Math.max(expectedSeconds, ...tracks.map(({ rows }) => rows.at(-1)?.seconds ?? 0))
  const timeAxis = createTimeAxis(lastSecond)

  return (
    <figure aria-label={label} className="rounded-lg bg-panel pt-4 pb-2">
      {tracks.map((track, index) => (
        <Track key={track.title} track={track} timeAxis={timeAxis} isLive={isLive} hasTimeLabels={index === tracks.length - 1} />
      ))}
    </figure>
  )
}

interface TrackProps {
  track: ChartTrack
  timeAxis: ChartAxis
  isLive: boolean
  hasTimeLabels: boolean
}

function Track({ track, timeAxis, isLive, hasTimeLabels }: TrackProps) {
  const { title, rows, series, height = 'medium', formatValue, formatAxis } = track
  const revealId = useId()
  const progress = (rows.at(-1)?.seconds ?? 0) / timeAxis.max
  const highest = Math.max(0, ...rows.flatMap(({ values }) => values.map((value) => value ?? 0)))
  const valueAxis = height === 'short' ? { ticks: [0, Math.max(highest, 1)], max: Math.max(highest, 1) } : createValueAxis(highest)

  return (
    <div className={hasTimeLabels ? '' : 'mb-4'}>
      <div className="mb-1 flex flex-wrap items-baseline justify-between gap-x-6 px-4">
        <h2 className="text-base font-semibold">{title}</h2>
        {series.length > 1 ? <Legend series={series} /> : null}
      </div>
      <div
        className={`chart-track ${HEIGHTS[height]}`}
        style={{ '--chart-clip': `url(#${revealId})` } as CSSProperties}
      >
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart
            data={rows}
            syncId={SYNC_ID}
            margin={{ top: 8, right: 20, bottom: 0, left: 4 }}
            accessibilityLayer
          >
            <CartesianGrid stroke="var(--color-grid)" />
            <XAxis
              dataKey="seconds"
              type="number"
              domain={[0, timeAxis.max]}
              ticks={timeAxis.ticks}
              interval={0}
              height={hasTimeLabels ? 30 : 8}
              tickFormatter={(seconds: number) => (hasTimeLabels ? `${seconds} s` : '')}
              tick={AXIS_TEXT}
              tickLine={false}
              axisLine={{ stroke: 'var(--color-edge)' }}
            />
            <YAxis
              domain={[0, valueAxis.max]}
              ticks={valueAxis.ticks}
              interval={0}
              tickFormatter={formatAxis}
              tick={AXIS_TEXT}
              tickLine={false}
              axisLine={false}
              width={64}
            />
            <Tooltip
              separator=": "
              isAnimationActive={false}
              cursor={{ stroke: 'var(--color-ink)', strokeWidth: 1 }}
              contentStyle={{
                backgroundColor: 'var(--color-raised)',
                border: '1px solid var(--color-edge)',
                borderRadius: 6,
                padding: '6px 10px',
                fontSize: 15,
              }}
              itemStyle={{ color: 'var(--color-ink)', padding: 0 }}
              labelStyle={{ color: 'var(--color-muted)' }}
              labelFormatter={(seconds) => `At ${Number(seconds).toFixed(0)} s`}
              formatter={(value) => formatValue(Number(value))}
            />
            <ChartReveal id={revealId} progress={progress} isLive={isLive} />
            {series.map((item, index) => renderSeries(item, index, rows.length === 1))}
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

function renderSeries({ name, color, isDashed, shape = 'line' }: ChartSeries, index: number, hasSinglePoint: boolean) {
  const shared = {
    name,
    dataKey: (row: ChartRow) => row.values[index],
    isAnimationActive: false,
  }
  if (shape === 'bar') {
    return <Bar key={name} {...shared} fill={color} maxBarSize={14} radius={[2, 2, 0, 0]} />
  }
  const stroke = {
    ...shared,
    stroke: color,
    strokeWidth: 2.5,
    strokeDasharray: isDashed ? DASH_PATTERN : undefined,
    dot: hasSinglePoint,
    activeDot: { r: 5, fill: color, stroke: 'var(--color-panel)', strokeWidth: 2 },
    type: 'monotone' as const,
  }
  if (shape === 'area') {
    return <Area key={name} {...stroke} fill={color} fillOpacity={0.18} />
  }
  return (
    <Fragment key={name}>
      {shape === 'band' ? (
        <Area
          dataKey={(row: ChartRow) => toBand(row.values, index)}
          fill={color}
          fillOpacity={0.24}
          stroke="none"
          activeDot={false}
          isAnimationActive={false}
          tooltipType="none"
          type="monotone"
        />
      ) : null}
      <Line {...stroke} />
    </Fragment>
  )
}

function toBand(values: ChartRow['values'], index: number): [number, number] | null {
  const upper = values[index]
  return upper == null ? null : [index === 0 ? 0 : (values[index - 1] ?? 0), upper]
}

function Legend({ series }: { series: ChartSeries[] }) {
  return (
    <ul className="flex gap-5 text-base text-muted">
      {series.map(({ name, color, isDashed }) => (
        <li key={name} className="flex items-center gap-2">
          <svg aria-hidden width="22" height="3">
            <line
              x2="22"
              y1="1.5"
              y2="1.5"
              stroke={color}
              strokeWidth="3"
              strokeDasharray={isDashed ? DASH_PATTERN : undefined}
            />
          </svg>
          {name}
        </li>
      ))}
    </ul>
  )
}
