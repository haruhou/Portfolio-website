import { useState } from "react"
import { Button, Popover, PopoverContent } from "@carbon/react"
import Icon from "./Icon"
import WorldMap, {
  type CountryPaint,
  type MapCamera,
  type MapPoint,
} from "./WorldMap"
import type { Geography, ResourceType } from "../data/dashboard"
import {
  MAP_VIEWS,
  SEVERITIES,
  alertDetailUrl,
  codeOfCountry,
  countryName,
  geographyOfCountry,
  getRumScores,
  getSyntheticMap,
  hasData,
  type MapTag,
  type MapView,
} from "../data/worldMap"

/** The small panel that is open on the map, if any. */
type Panel = {
  kind: "country" | "tag"
  code: string
  /** Anchor, as a percentage of the map. */
  x: number
  y: number
}

/** The country under the pointer, with where the pointer entered it. */
export type Hover = MapPoint & { code: string }

type PopoverAlign =
  | "top"
  | "top-start"
  | "top-end"
  | "bottom"
  | "bottom-start"
  | "bottom-end"

/** Keeps a panel on the map: above the anchor low down, inward at the sides. */
const alignFor = (x: number, y: number) =>
  `${y > 55 ? "top" : "bottom"}${x < 20 ? "-start" : x > 80 ? "-end" : ""}` as PopoverAlign

function tagSeverityColor(severity: number): string {
  if (severity <= 1) return "#da1e28"
  if (severity <= 2) return "#ff832b"
  if (severity <= 4) return "#f1c21b"
  if (severity === 5) return "#0f62fe"
  return "#8d8d8d"
}

function mapTooltipAlign(x: number, y: number) {
  const vertical = y < 15 ? "align-below" : "align-above"
  const horizontal = x < 20 ? "align-left" : x > 80 ? "align-right" : "align-center"
  return `${vertical} ${horizontal}`
}

/**
 * Tags closer together than this (in % of the visible map) are merged into one
 * cluster. Zooming in moves them apart again.
 */
const CLUSTER_DX = 7
const CLUSTER_DY = 6

type Cluster = {
  members: MapTag[]
  /** Position in the visible area, in %. */
  at: MapPoint
  /** Held back from merging, e.g. the tag whose panel is open. */
  pinned: boolean
}

function clusterTags(
  tags: MapTag[],
  camera: MapCamera,
  keepApart?: string,
): Cluster[] {
  const clusters: Cluster[] = []
  for (const tag of tags) {
    const at = camera.project(tag)
    if (!camera.isVisible(at)) continue
    const pinned = tag.code === keepApart
    // At full zoom there is nothing left to split, so tags are never merged.
    const near =
      camera.canZoomIn && !pinned
        ? clusters.find(
            (cluster) =>
              !cluster.pinned &&
              Math.abs(cluster.at.x - at.x) < CLUSTER_DX &&
              Math.abs(cluster.at.y - at.y) < CLUSTER_DY,
          )
        : undefined
    if (near) {
      const count = near.members.length
      near.members.push(tag)
      near.at = {
        x: (near.at.x * count + at.x) / (count + 1),
        y: (near.at.y * count + at.y) / (count + 1),
      }
    } else {
      clusters.push({ members: [tag], at, pinned })
    }
  }
  return clusters
}

// Dark purple = poor, light purple = good.
const HEAT_COLORS = [
  "#6929c4",
  "#8a3ffc",
  "#a56eff",
  "#be95ff",
  "#d4bbff",
  "#e8daff",
  "#f6f2ff",
]

const GRAY_20 = "#e0e0e0"
const SUBTLE_BORDER = "var(--cds-border-subtle-01, #c6c6c6)"
const STRONG_BORDER = "var(--cds-border-strong-01, #8d8d8d)"

const heatColor = (score: number) =>
  HEAT_COLORS[
    Math.min(HEAT_COLORS.length - 1, Math.floor((score / 100) * HEAT_COLORS.length))
  ]

/** Gray 20 with a subtle border: no data, or outside the current filters. */
function mutedPaint(code: string): CountryPaint {
  const reason = hasData(code) ? "outside the current filters" : "no data"
  return {
    fill: GRAY_20,
    stroke: SUBTLE_BORDER,
    title: `${countryName(code)}: ${reason}`,
  }
}

const eventsLabel = (count: number) => `${count} ${count === 1 ? "event" : "events"}`

type MapPanelProps = {
  /** Real user monitoring map. When false, shows the synthetic map. */
  rum?: boolean
  resourceType: ResourceType
  geography: Geography
  filters: string[]
  onGeographyChange: (value: Geography) => void
  /** Country hovered on either map, so both can show it. */
  hovered?: Hover | null
  onHoveredChange?: (hover: Hover | null) => void
}

export default function MapPanel({
  rum = false,
  resourceType,
  geography,
  filters,
  onGeographyChange,
  hovered = null,
  onHoveredChange,
}: MapPanelProps) {
  const [view, setView] = useState<MapView>("Performance")
  const measure = view === "Availability" ? "availability" : "performance"
  const [panel, setPanel] = useState<Panel | null>(null)

  /** Only closes the panel it belongs to, so opening another isn't undone. */
  const closePanel = (kind: Panel["kind"], code: string) =>
    setPanel((current) =>
      current?.kind === kind && current.code === code ? null : current,
    )

  const clickCountry = (code: string, point: MapPoint) =>
    setPanel({ kind: "country", code, ...point })

  const clickTag = (code: string, x: number, y: number) =>
    setPanel({ kind: "tag", code, x, y })

  const rumScores = rum
    ? getRumScores(resourceType, geography, filters, view)
    : null
  const synthetic = rum
    ? null
    : getSyntheticMap(resourceType, geography, filters, view)

  const paint = (code: string): CountryPaint => {
    if (rumScores) {
      const score = rumScores.get(code)
      if (score === undefined) return mutedPaint(code)
      return {
        fill: heatColor(score),
        stroke: STRONG_BORDER,
        title: `${countryName(code)}: ${score}% ${measure}`,
      }
    }
    if (!synthetic?.inScope.has(code)) return mutedPaint(code)
    return {
      fill: "#f4f4f4",
      stroke: STRONG_BORDER,
      title: countryName(code),
    }
  }

  const isEmpty = rumScores ? rumScores.size === 0 : synthetic?.tags.length === 0

  /** One line about a country, for its hover label and its panel. */
  const countrySummary = (code: string) => {
    if (!hasData(code)) return "No data"
    if (rumScores) {
      const score = rumScores.get(code)
      return score === undefined
        ? "Outside the current filters"
        : `${score}% ${measure}`
    }
    if (!synthetic?.inScope.has(code)) return "Outside the current filters"
    const tag = synthetic.tags.find((item) => item.code === code)
    if (!tag) return `No ${measure} events`
    return `${eventsLabel(tag.count)}, highest severity ${
      SEVERITIES[tag.severity].label
    }`
  }

  const countryPanel = panel?.kind === "country" ? panel : null
  const filterTarget = countryPanel
    ? geographyOfCountry(countryPanel.code)
    : undefined

  const renderTag = (tag: MapTag, at: MapPoint) => {
    const severity = SEVERITIES[tag.severity]
    const description = `${countryName(tag.code)}: ${eventsLabel(
      tag.count,
    )}, highest severity ${severity.label}`
    const open = panel?.kind === "tag" && panel.code === tag.code
    return (
      <Popover
        align={alignFor(at.x, at.y)}
        caret={false}
        className={`map-popover map-tag-anchor${open ? " is-open" : ""}`}
        key={tag.code}
        onRequestClose={() => closePanel("tag", tag.code)}
        open={open}
        style={{ left: `${at.x}%`, top: `${at.y}%` }}
      >
        <button
          aria-expanded={open}
          aria-label={description}
          className="map-tag"
          onClick={() => clickTag(tag.code, tag.x, tag.y)}
          type="button"
        >
          <Icon name={severity.icon} />
          {tag.count}
        </button>
        {!open && (
          <div
            className={`carbon-multi-tooltip map-tag-tooltip ${mapTooltipAlign(
              at.x,
              at.y,
            )}`}
            role="tooltip"
          >
            <div className="multi-tooltip-row">
              <i
                aria-hidden="true"
                style={{ background: tagSeverityColor(tag.severity) }}
              />
              <span className="tooltip-resource">
                {countryName(tag.code)}
              </span>
              <span className="tooltip-cause">{tag.cause}</span>
            </div>
          </div>
        )}
        <PopoverContent className="map-popover-content">
          <div className="map-popover-body">
            <h4>
              <Icon name={severity.icon} />
              {severity.label} alert
            </h4>
            <dl>
              <dt>Location</dt>
              <dd>{countryName(tag.code)}</dd>
              <dt>Cause</dt>
              <dd>{tag.cause}</dd>
              <dt>Resource</dt>
              <dd>{tag.resource}</dd>
              <dt>Events</dt>
              <dd>{tag.count}</dd>
            </dl>
            <Button
              href={alertDetailUrl(tag.code, tag.resource)}
              kind="ghost"
              rel="noopener noreferrer"
              size="sm"
              target="_blank"
            >
              Go to alert detail
            </Button>
          </div>
        </PopoverContent>
      </Popover>
    )
  }

  /** Several nearby tags as one; clicking it zooms in until they separate. */
  const renderCluster = (cluster: Cluster, camera: MapCamera) => {
    const { members, at } = cluster
    const total = members.reduce((sum, tag) => sum + tag.count, 0)
    const worst = SEVERITIES[Math.min(...members.map((tag) => tag.severity))]
    const description = `${eventsLabel(total)} in ${members.length} locations, highest severity ${
      worst.label
    }. Click to zoom in.`
    const center = {
      x: members.reduce((sum, tag) => sum + tag.x, 0) / members.length,
      y: members.reduce((sum, tag) => sum + tag.y, 0) / members.length,
    }
    return (
      <div
        className="map-cluster-anchor"
        key={members.map((tag) => tag.code).join("-")}
        style={{ left: `${at.x}%`, top: `${at.y}%` }}
      >
        <button
          aria-label={description}
          className="map-tag map-tag--cluster"
          onClick={() => camera.zoomAt(center)}
          type="button"
        >
          <Icon name={worst.icon} />
          {total}
        </button>
        <div
          className={`carbon-multi-tooltip map-tag-tooltip ${mapTooltipAlign(
            at.x,
            at.y,
          )}`}
          role="tooltip"
        >
          {members.map((member) => (
            <div className="multi-tooltip-row" key={member.code}>
              <i
                aria-hidden="true"
                style={{ background: tagSeverityColor(member.severity) }}
              />
              <span className="tooltip-resource">
                {countryName(member.code)}
              </span>
              <span className="tooltip-cause">{member.cause}</span>
            </div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <section className="map-panel">
      <header>
        <h3>{rum ? "RUM world view" : "Synthetic world view"}</h3>
        <div className="map-tools">
          {MAP_VIEWS.map((item) => (
            <button key={item} onClick={() => setView(item)}>
              <Icon name={view === item ? "radioOn" : "radioOff"} size={20} />
              {item}
            </button>
          ))}
          <span className="map-icon-actions">
            <button aria-label="List view">
              <Icon name="list" />
            </button>
            <button aria-label="Download">
              <Icon name="download" />
            </button>
            <button aria-label="Maximize">
              <Icon name="maximize" />
            </button>
          </span>
        </div>
      </header>
      <WorldMap
        highlighted={hovered?.code ?? countryPanel?.code}
        isClickable={hasData}
        label={`${rum ? "RUM" : "Synthetic"} world map, ${measure}`}
        onCountryClick={clickCountry}
        onCountryEnter={(code, point) => onHoveredChange?.({ code, ...point })}
        onCountryLeave={() => onHoveredChange?.(null)}
        paint={paint}
        selected={codeOfCountry(geography)}
      >
        {(camera) => {
          const hoverAt = hovered ? camera.project(hovered) : null
          const countryAt = countryPanel ? camera.project(countryPanel) : null

          return (
            <>
              {synthetic &&
                clusterTags(
                  synthetic.tags,
                  camera,
                  panel?.kind === "tag" ? panel.code : undefined,
                ).map((cluster) =>
                  cluster.members.length === 1
                    ? renderTag(cluster.members[0], cluster.at)
                    : renderCluster(cluster, camera),
                )}
              {hovered &&
                hoverAt &&
                camera.isVisible(hoverAt) &&
                hovered.code !== countryPanel?.code && (
                  <div
                    className="map-hover-anchor"
                    style={{ left: `${hoverAt.x}%`, top: `${hoverAt.y}%` }}
                  >
                    <div
                      className={`carbon-multi-tooltip map-country-tooltip ${mapTooltipAlign(
                        hoverAt.x,
                        hoverAt.y,
                      )}`}
                      role="tooltip"
                    >
                      <div className="multi-tooltip-row">
                        <i
                          aria-hidden="true"
                          style={{ background: "#0f62fe" }}
                        />
                        <span className="tooltip-resource">
                          {countryName(hovered.code)}
                        </span>
                        <span className="tooltip-cause">
                          {countrySummary(hovered.code)}
                        </span>
                      </div>
                    </div>
                  </div>
                )}
              {countryPanel && countryAt && camera.isVisible(countryAt) && (
                <Popover
                  align={alignFor(countryAt.x, countryAt.y)}
                  caret={false}
                  className="map-popover map-country-anchor"
                  onRequestClose={() =>
                    closePanel("country", countryPanel.code)
                  }
                  open
                  style={{ left: `${countryAt.x}%`, top: `${countryAt.y}%` }}
                >
                  <PopoverContent className="map-popover-content">
                    <div className="map-popover-body">
                      <h4>{countryName(countryPanel.code)}</h4>
                      <p>{countrySummary(countryPanel.code)}</p>
                      <Button
                        disabled={!filterTarget || filterTarget === geography}
                        kind="ghost"
                        onClick={() => {
                          if (!filterTarget) return
                          onGeographyChange(filterTarget)
                          setPanel(null)
                          onHoveredChange?.(null)
                        }}
                        size="sm"
                      >
                        Filter this country
                      </Button>
                    </div>
                  </PopoverContent>
                </Popover>
              )}
              {isEmpty && (
                <p className="map-empty" role="status">
                  No {rum ? "data" : "events"} match the current filters.
                </p>
              )}
            </>
          )
        }}
      </WorldMap>
      {rum ? (
        <div className="heat-legend">
          <span>0%</span>
          {HEAT_COLORS.map((color) => (
            <i key={color} style={{ background: color }} />
          ))}
          <span>100%</span>
          <span className="no-data-key">
            <i />
            No data or outside filters
          </span>
        </div>
      ) : (
        <div className="severity-legend">
          {SEVERITIES.map(({ label, icon }) => (
            <span key={label}>
              <Icon name={icon} />
              {label}
            </span>
          ))}
        </div>
      )}
    </section>
  )
}
