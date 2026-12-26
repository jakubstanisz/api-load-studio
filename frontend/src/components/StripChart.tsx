import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { createTimeAxis, createValueAxis, type ChartAxis } from '../utils/chart'

export interface ChartSeries {
  name: string
  color: string
  isDashed?: boolean
}

export interface ChartRow {
  seconds: number
  values: (number | null)[]
}

export interface ChartTrack {
  title: string
  rows: ChartRow[]
  series: ChartSeries[]
  isTall?: boolean
  formatValue: (value: number) => string
  formatAxis: (value: number) => string
}

interface StripChartProps {
  label: string
  tracks: ChartTrack[]
  expectedSeconds?: number
}

const SYNC_ID = 'strip-chart'
const DASH_PATTERN = '6 4'
const AXIS_TEXT = { fill: 'var(--color-muted)', fontSize: 14 }

export function StripChart({ label, tracks, expectedSeconds = 0 }: StripChartProps) {
  const lastSecond = Math.max(expectedSeconds, ...tracks.map(({ rows }) => rows.at(-1)?.seconds ?? 0))
  const timeAxis = createTimeAxis(lastSecond)

  return (
    <figure aria-label={label} className="bg-paper pt-4 pb-2 max-sm:-mx-4">
      {tracks.map((track, index) => (
        <Track key={track.title} track={track} timeAxis={timeAxis} hasTimeLabels={index === tracks.length - 1} />
      ))}
    </figure>
  )
}

interface TrackProps {
  track: ChartTrack
  timeAxis: ChartAxis
  hasTimeLabels: boolean
}

function Track({ track, timeAxis, hasTimeLabels }: TrackProps) {
  const { title, rows, series, isTall, formatValue, formatAxis } = track
  const valueAxis = createValueAxis(Math.max(0, ...rows.flatMap(({ values }) => values.map((value) => value ?? 0))))

  return (
    <div className={hasTimeLabels ? '' : 'mb-4'}>
      <div className="mb-1 flex flex-wrap items-baseline justify-between gap-x-6 px-4">
        <h2 className="text-base font-semibold">{title}</h2>
        {series.length > 1 ? <Legend series={series} /> : null}
      </div>
      <div className={isTall ? 'h-64' : 'h-44'}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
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
              isAnimationActive={false}
              cursor={{ stroke: 'var(--color-ink)', strokeWidth: 1 }}
              contentStyle={{
                backgroundColor: 'var(--color-page)',
                border: '1px solid var(--color-edge)',
                borderRadius: 3,
                padding: '6px 10px',
                fontSize: 15,
              }}
              itemStyle={{ color: 'var(--color-ink)', padding: 0 }}
              labelStyle={{ color: 'var(--color-muted)' }}
              labelFormatter={(seconds) => `At ${Number(seconds).toFixed(0)} s`}
              formatter={(value) => formatValue(Number(value))}
            />
            {series.map(({ name, color, isDashed }, index) => (
              <Line
                key={name}
                name={name}
                dataKey={(row: ChartRow) => row.values[index]}
                stroke={color}
                strokeWidth={2}
                strokeDasharray={isDashed ? DASH_PATTERN : undefined}
                dot={rows.length === 1}
                activeDot={{ r: 4, stroke: 'var(--color-paper)', strokeWidth: 2 }}
                isAnimationActive={false}
                type="linear"
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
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
