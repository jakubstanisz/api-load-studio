import { usePlotArea } from 'recharts'

interface ChartRevealProps {
  id: string
  progress: number
  isLive: boolean
}

const VERTICAL_SPACE = 8
const FINISHED_OVERHANG = 8
const LIVE_OVERHANG = 1

export function ChartReveal({ id, progress, isLive }: ChartRevealProps) {
  const plot = usePlotArea()
  if (!plot) {
    return null
  }
  const { x, y, width, height } = plot
  const overhang = isLive ? LIVE_OVERHANG : FINISHED_OVERHANG

  return (
    <>
      <defs>
        <clipPath id={id}>
          <rect
            className="chart-reveal"
            x={x - width}
            y={y - VERTICAL_SPACE}
            width={width * 2 + overhang}
            height={height + VERTICAL_SPACE}
            style={{ transform: `translateX(${(progress - 1) * width}px)` }}
          />
        </clipPath>
      </defs>
      {isLive ? (
        <line
          className="chart-reveal"
          x1={x}
          x2={x}
          y1={y}
          y2={y + height}
          stroke="var(--color-muted)"
          strokeOpacity={0.6}
          style={{ transform: `translateX(${progress * width}px)` }}
        />
      ) : null}
    </>
  )
}
