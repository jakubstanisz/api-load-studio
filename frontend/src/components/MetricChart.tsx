import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { createTimeAxis, createValueAxis } from '../utils/chart'

export interface ChartSeries {
  name: string
  color: string
  isDashed?: boolean
}

export interface ChartRow {
  seconds: number
  values: (number | null)[]
}

interface MetricChartProps {
  title: string
  rows: ChartRow[]
  series: ChartSeries[]
  formatValue: (value: number) => string
  formatAxis: (value: number) => string
}

const DASH_PATTERN = '5 4'
const AXIS_TEXT = { fill: 'var(--color-muted)', fontSize: 12 }

export function MetricChart({ title, rows, series, formatValue, formatAxis }: MetricChartProps) {
  const timeAxis = createTimeAxis(rows.at(-1)?.seconds ?? 0)
  const valueAxis = createValueAxis(Math.max(0, ...rows.flatMap(({ values }) => values.map((value) => value ?? 0))))

  return (
    <figure className="panel min-w-0 p-5">
      <figcaption className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <span className="font-semibold">{title}</span>
        {series.length > 1 && (
          <span className="flex gap-4 text-sm text-muted">
            {series.map(({ name, color, isDashed }) => (
              <span key={name} className="flex items-center gap-1.5">
                <svg aria-hidden width="18" height="2">
                  <line
                    x2="18"
                    y1="1"
                    y2="1"
                    stroke={color}
                    strokeWidth="2"
                    strokeDasharray={isDashed ? DASH_PATTERN : undefined}
                  />
                </svg>
                {name}
              </span>
            ))}
          </span>
        )}
      </figcaption>
      <div className="h-56">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={rows} margin={{ top: 8, right: 16, bottom: 0, left: 0 }} accessibilityLayer>
            <CartesianGrid stroke="var(--color-line)" strokeOpacity={0.6} vertical={false} />
            <XAxis
              dataKey="seconds"
              type="number"
              domain={[0, timeAxis.max]}
              ticks={timeAxis.ticks}
              interval={0}
              tickFormatter={(seconds: number) => `${seconds} s`}
              tick={AXIS_TEXT}
              tickLine={false}
              axisLine={{ stroke: 'var(--color-line)' }}
            />
            <YAxis
              domain={[0, valueAxis.max]}
              ticks={valueAxis.ticks}
              interval={0}
              tickFormatter={formatAxis}
              tick={AXIS_TEXT}
              tickLine={false}
              axisLine={false}
              width={56}
            />
            <Tooltip
              isAnimationActive={false}
              cursor={{ stroke: 'var(--color-muted)', strokeWidth: 1 }}
              contentStyle={{
                backgroundColor: 'var(--color-raised)',
                border: '1px solid var(--color-line)',
                borderRadius: 6,
                fontSize: 13,
              }}
              itemStyle={{ color: 'var(--color-ink)', padding: 0 }}
              labelStyle={{ color: 'var(--color-muted)' }}
              labelFormatter={(seconds) => `At ${Number(seconds).toFixed(1)} s`}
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
                activeDot={{ r: 4, stroke: 'var(--color-panel)', strokeWidth: 2 }}
                isAnimationActive={false}
                type="linear"
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </figure>
  )
}
