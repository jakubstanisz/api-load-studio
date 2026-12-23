import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { MetricsSample } from '../types/run'

export interface ChartSeries {
  name: string
  color: string
  value: (sample: MetricsSample) => number | null
}

interface MetricChartProps {
  title: string
  samples: MetricsSample[]
  series: ChartSeries[]
  formatValue: (value: number) => string
  formatAxis: (value: number) => string
}

const AXIS_TEXT = { fill: 'var(--color-muted)', fontSize: 12 }

export function MetricChart({ title, samples, series, formatValue, formatAxis }: MetricChartProps) {
  return (
    <figure className="panel min-w-0 p-5">
      <figcaption className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <span className="font-semibold">{title}</span>
        {series.length > 1 && (
          <span className="flex gap-4 text-sm text-muted">
            {series.map(({ name, color }) => (
              <span key={name} className="flex items-center gap-1.5">
                <span aria-hidden className="h-0.5 w-4 rounded-full" style={{ backgroundColor: color }} />
                {name}
              </span>
            ))}
          </span>
        )}
      </figcaption>
      <div className="h-56">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={samples} margin={{ top: 4, right: 8, bottom: 0, left: 0 }} accessibilityLayer>
            <CartesianGrid stroke="var(--color-line)" strokeOpacity={0.6} vertical={false} />
            <XAxis
              dataKey={toSeconds}
              type="number"
              domain={[0, Math.ceil]}
              allowDecimals={false}
              tickFormatter={(seconds: number) => `${seconds} s`}
              tick={AXIS_TEXT}
              tickLine={false}
              axisLine={{ stroke: 'var(--color-line)' }}
              minTickGap={32}
            />
            <YAxis
              domain={[0, 'auto']}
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
            {series.map(({ name, color, value }) => (
              <Line
                key={name}
                name={name}
                dataKey={value}
                stroke={color}
                strokeWidth={2}
                dot={samples.length === 1}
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

function toSeconds(sample: MetricsSample): number {
  return sample.elapsedMs / 1_000
}
