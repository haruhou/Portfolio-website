import { useState, type PointerEvent } from "react"
import DataSourceTag, { type DataSource } from "./DataSourceTag"
import Icon from "./Icon"

const SERIES_COLORS = ["purple", "blue", "teal"]
const SERIES_HEX = ["#6929c4", "#1192e8", "#005d5d"]
const POINTS = 24

export type ChartMetric =
  | "latency"
  | "performance"
  | "uptime"
  | "availability"
  | "errors"

type MetricConfig = {
  title: string
  subtitle: string
  source: DataSource
  chartType: "area" | "bar" | "stepped"
  /** Y axis from top to bottom. */
  ticks: number[]
  /** Mock series range, inside the axis range. */
  low: number
  high: number
  /** Alert line. Values past it, in the direction of `breach`, are bad. */
  threshold: { value: number; label: string; breach: "above" | "below" }
}

const percentTicks = [100, 95, 90, 85, 80, 75, 70, 65, 60, 55]
const msTicks = [90, 80, 70, 60, 50, 40, 30, 20, 10, 0]

const METRICS: Record<ChartMetric, MetricConfig> = {
  latency: {
    title: "Latency",
    subtitle: "Average latency (ms)",
    source: "Synthetics",
    chartType: "area",
    ticks: msTicks,
    low: 25,
    high: 75,
    threshold: { value: 60, label: "Alert 60 ms", breach: "above" },
  },
  performance: {
    title: "Performance",
    subtitle: "Average performance (ms)",
    source: "RUM",
    chartType: "area",
    ticks: msTicks,
    low: 20,
    high: 70,
    threshold: { value: 55, label: "Alert 55 ms", breach: "above" },
  },
  uptime: {
    title: "Uptime percentage",
    subtitle: "Average uptime (%)",
    source: "Synthetics",
    chartType: "stepped",
    ticks: percentTicks,
    low: 82,
    high: 99,
    threshold: { value: 90, label: "SLA 90%", breach: "below" },
  },
  availability: {
    title: "Availability",
    subtitle: "Average availability (%)",
    source: "RUM",
    chartType: "area",
    ticks: percentTicks,
    low: 78,
    high: 98,
    threshold: { value: 90, label: "SLA 90%", breach: "below" },
  },
  errors: {
    title: "Most erroring",
    subtitle: "Errors",
    source: "Synthetics",
    chartType: "bar",
    ticks: msTicks,
    low: 10,
    high: 60,
    threshold: { value: 40, label: "Alert 40", breach: "above" },
  },
}

const hash = (text: string) =>
  [...text].reduce((total, char) => (total * 31 + char.charCodeAt(0)) >>> 0, 7)

const noise = (seed: number, index: number) => {
  const value = Math.sin(seed * 12.9898 + index * 78.233) * 43758.5453
  return value - Math.floor(value)
}

function formatMetricValue(metric: ChartMetric, rawValue: number): string {
  switch (metric) {
    case "latency":
    case "performance":
      return `${Math.round(rawValue)} ms`
    case "uptime":
    case "availability":
      return `${rawValue.toFixed(1)}%`
    case "errors":
      return `${Math.round(rawValue)}`
  }
}

/** Mock series, always the same for a metric and resource. Values are 0-100 (% of the axis height). */
function seriesFor(
  metric: ChartMetric,
  entity: string,
  config: MetricConfig,
  pointsCount: number = POINTS,
) {
  const seed = hash(`${metric}:${entity}`)
  const top = config.ticks[0]
  const bottom = config.ticks[config.ticks.length - 1]
  const span = config.high - config.low
  const base = config.low + span * (0.3 + 0.4 * noise(seed, 0))
  const phase = noise(seed, 1) * 6

  return Array.from({ length: pointsCount }, (_, index) => {
    const wave = Math.sin(index / 3 + phase) * span * 0.18
    const jitter = (noise(seed, index + 2) - 0.5) * span * 0.3
    const rawValue = Math.min(config.high, Math.max(config.low, base + wave + jitter))
    const y = ((top - rawValue) / (top - bottom)) * 100
    return { rawValue, y }
  })
}

type LinePlotProps = {
  metric: ChartMetric
  entities: string[]
  label: string
  /** Draws the alert line. */
  showThreshold?: boolean
}

/** Y axis and plot visualization. */
export function LinePlot({
  metric,
  entities,
  label,
  showThreshold = false,
}: LinePlotProps) {
  const [hoverIndex, setHoverIndex] = useState<number | null>(null)
  const config = METRICS[metric]
  const isBar = config.chartType === "bar"
  const pointsCount = isBar ? 12 : 24
  const { threshold } = config
  const top = config.ticks[0]
  const bottom = config.ticks[config.ticks.length - 1]
  // Same scale as the series: 0 is the top of the plot, 100 the bottom.
  const thresholdY = ((top - threshold.value) / (top - bottom)) * 100

  const allSeries = entities.map((entity) =>
    seriesFor(metric, entity, config, pointsCount),
  )

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const bounds = e.currentTarget.getBoundingClientRect()
    const relativeX = (e.clientX - bounds.left) / bounds.width
    const clampedIndex = Math.max(
      0,
      Math.min(pointsCount - 1, Math.round(relativeX * (pointsCount - 1))),
    )
    setHoverIndex(clampedIndex)
  }

  const hoverXPercent =
    hoverIndex !== null
      ? isBar
        ? ((hoverIndex + 0.5) / pointsCount) * 100
        : (hoverIndex / (pointsCount - 1)) * 100
      : null

  const renderChartElements = () => {
    if (config.chartType === "bar") {
      const groupWidth = 100 / pointsCount
      const barWidth = groupWidth * 0.22
      const gap = groupWidth * 0.05
      const groupOffset = (groupWidth - (3 * barWidth + 2 * gap)) / 2

      return (
        <>
          {allSeries.map((points, seriesIdx) =>
            points.map((pt, i) => {
              const x = i * groupWidth + groupOffset + seriesIdx * (barWidth + gap)
              const y = pt.y
              const height = Math.max(2, 100 - pt.y)
              const isHovered = hoverIndex === i
              return (
                <rect
                  key={`${entities[seriesIdx]}-${i}`}
                  x={x}
                  y={y}
                  width={barWidth}
                  height={height}
                  fill={SERIES_HEX[seriesIdx]}
                  opacity={hoverIndex === null || isHovered ? 0.85 : 0.3}
                  rx="1"
                />
              )
            }),
          )}
        </>
      )
    }

    if (config.chartType === "stepped") {
      return (
        <>
          <defs>
            {entities.map((entity, index) => (
              <linearGradient
                id={`grad-stepped-${metric}-${index}`}
                key={entity}
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop offset="0%" stopColor={SERIES_HEX[index]} stopOpacity="0.2" />
                <stop offset="100%" stopColor={SERIES_HEX[index]} stopOpacity="0.0" />
              </linearGradient>
            ))}
          </defs>
          {allSeries.map((points, index) => {
            const stepPoints: string[] = []
            points.forEach((pt, i) => {
              const curX = (i / (pointsCount - 1)) * 100
              if (i === 0) {
                stepPoints.push(`${curX},${pt.y}`)
              } else {
                const prevY = points[i - 1].y
                stepPoints.push(`${curX},${prevY}`)
                stepPoints.push(`${curX},${pt.y}`)
              }
            })
            const linePath = stepPoints.join(" ")
            const areaD = `M 0,100 L ${stepPoints.join(" L ")} L 100,100 Z`

            return (
              <g key={entities[index]}>
                <path
                  d={areaD}
                  fill={`url(#grad-stepped-${metric}-${index})`}
                />
                <polyline
                  className={SERIES_COLORS[index]}
                  fill="none"
                  points={linePath}
                  stroke="currentColor"
                  strokeWidth="2"
                  vectorEffect="non-scaling-stroke"
                />
              </g>
            )
          })}
        </>
      )
    }

    // Default "area" chart
    return (
      <>
        <defs>
          {entities.map((entity, index) => (
            <linearGradient
              id={`grad-area-${metric}-${index}`}
              key={entity}
              x1="0"
              y1="0"
              x2="0"
              y2="1"
            >
              <stop offset="0%" stopColor={SERIES_HEX[index]} stopOpacity="0.22" />
              <stop offset="100%" stopColor={SERIES_HEX[index]} stopOpacity="0.0" />
            </linearGradient>
          ))}
        </defs>
        {allSeries.map((points, index) => {
          const linePoints = points
            .map((pt, i) => `${(i / (pointsCount - 1)) * 100},${pt.y}`)
            .join(" ")
          const areaD = `M 0,100 L ${points
            .map((pt, i) => `${(i / (pointsCount - 1)) * 100},${pt.y}`)
            .join(" L ")} L 100,100 Z`

          return (
            <g key={entities[index]}>
              <path
                d={areaD}
                fill={`url(#grad-area-${metric}-${index})`}
              />
              <polyline
                className={SERIES_COLORS[index]}
                fill="none"
                points={linePoints}
                stroke="currentColor"
                strokeWidth="2"
                vectorEffect="non-scaling-stroke"
              />
            </g>
          )
        })}
      </>
    )
  }

  return (
    <div className="line-chart" aria-label={label}>
      <div className="y-axis">
        {config.ticks.map((tick) => (
          <span key={tick}>{tick}</span>
        ))}
      </div>
      <div
        className="plot"
        onPointerMove={handlePointerMove}
        onPointerLeave={() => setHoverIndex(null)}
      >
        <svg
          aria-hidden="true"
          preserveAspectRatio="none"
          viewBox="0 0 100 100"
        >
          {showThreshold && (
            <line
              className="threshold-line"
              x1="0"
              x2="100"
              y1={thresholdY}
              y2={thresholdY}
              vectorEffect="non-scaling-stroke"
            />
          )}
          {renderChartElements()}
          {hoverXPercent !== null && hoverIndex !== null && (
            <line
              className="chart-hover-line"
              x1={hoverXPercent}
              x2={hoverXPercent}
              y1="0"
              y2="100"
              vectorEffect="non-scaling-stroke"
            />
          )}
        </svg>
        {!isBar && hoverXPercent !== null && hoverIndex !== null && (
          <>
            {allSeries.map((points, index) => (
              <span
                className={`chart-hover-dot ${SERIES_COLORS[index]}`}
                key={entities[index]}
                style={{
                  left: `${hoverXPercent}%`,
                  top: `${points[hoverIndex].y}%`,
                }}
              />
            ))}
          </>
        )}
        {showThreshold && (
          <span
            className="threshold-label"
            style={{
              top: `${thresholdY}%`,
              transform:
                threshold.breach === "above"
                  ? "translateY(2px)"
                  : "translateY(calc(-100% - 2px))",
            }}
          >
            {threshold.label}
          </span>
        )}
        {hoverXPercent !== null && hoverIndex !== null && (
          <div
            className="carbon-multi-tooltip chart-hover-tooltip"
            role="tooltip"
            style={{
              top: "8px",
              ...(hoverXPercent > 50
                ? { right: `calc(${100 - hoverXPercent}% + 10px)`, left: "auto" }
                : { left: `calc(${hoverXPercent}% + 10px)`, right: "auto" }),
            }}
          >
            {allSeries.map((points, index) => (
              <div className="multi-tooltip-row" key={entities[index]}>
                <i
                  aria-hidden="true"
                  style={{ background: SERIES_HEX[index] }}
                />
                <span className="tooltip-resource">{entities[index]}</span>
                <span className="tooltip-cause font-mono">
                  {formatMetricValue(metric, points[hoverIndex].rawValue)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

type MetricChartProps = {
  metric: ChartMetric
  entities: string[]
  /** Resources in scope that are not plotted. */
  more?: number
  /** Replaces the default title. */
  title?: string
}

export default function MetricChart({
  metric,
  entities,
  more = 0,
  title,
}: MetricChartProps) {
  const config = { ...METRICS[metric], title: title ?? METRICS[metric].title }

  return (
    <section className="widget chart-widget" id={`widget-${metric}`}>
      <header className="widget-header">
        <div>
          <h3>{config.title}</h3>
          <p>{config.subtitle}</p>
        </div>
        <div>
          <DataSourceTag source={config.source} />
          <button aria-label="More options">
            <Icon name="overflow" />
          </button>
        </div>
      </header>
      <LinePlot
        entities={entities}
        label={`${config.title} line chart`}
        metric={metric}
        showThreshold
      />
      <div className="chart-legend">
        {entities.map((entity, index) => (
          <span key={entity}>
            <i className={SERIES_COLORS[index]} />
            {entity}
          </span>
        ))}
        {more > 0 && <span className="chart-legend-more">+{more} more</span>}
      </div>
    </section>
  )
}
