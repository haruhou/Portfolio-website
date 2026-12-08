import { useMemo } from "react"
import { ArrowLeft } from "@carbon/icons-react"
import {
  getDashboardData,
  type Geography,
  type ResourceType,
  type TimeSpan,
} from "../data/dashboard"
import { hash, regionLevel } from "../data/worldMap"

/** KPIs where a lower number is worse (availability and uptime). */
const LOWER_IS_WORSE = new Set([2, 4])

/** One-word names, so the card title stays on a single line. */
const SHORT_TITLES = ["Events", "Performance", "Availability", "Errors", "Uptime"]

type RegionBreakdownProps = {
  /** Index of the selected KPI in the summary. */
  kpiIndex: number
  resourceType: ResourceType
  geography: Geography
  timeSpan: TimeSpan
  filters: string[]
  onSelect: (region: Geography) => void
}

/**
 * The selected KPI ranked by region, worst first. Worldwide ranks continents,
 * a continent ranks its countries. Picking a row sets the dashboard Region.
 */
export default function RegionBreakdown({
  kpiIndex,
  resourceType,
  geography,
  timeSpan,
  filters,
  onSelect,
}: RegionBreakdownProps) {
  const { parent } = regionLevel(geography)

  const rows = useMemo(() => {
    const level = regionLevel(geography)

    const ranked = level.names.map((name) => {
      const raw = getDashboardData(resourceType, name, timeSpan, filters)
        .summary[kpiIndex].value
      const base = parseFloat(raw.replace(/,/g, ""))
      const unit = raw.replace(/[\d.,\s-]/g, "")
      // The mock scale factors are shared, so add a stable per-region spread.
      const spread = hash(`${name}|${kpiIndex}|${resourceType}`)
      const value = unit === "%"
        ? Math.min(99, Math.round(base * (0.85 + spread * 0.3)))
        : Math.max(1, Math.round(base * (0.7 + spread * 0.6)))
      return { name, value, text: `${value.toLocaleString()}${unit}` }
    })

    ranked.sort((a, b) =>
      LOWER_IS_WORSE.has(kpiIndex) ? a.value - b.value : b.value - a.value,
    )
    return ranked.slice(0, 5)
  }, [kpiIndex, resourceType, geography, timeSpan, filters])

  return (
    <div className="impacted-card">
      <div className="impacted-inner">
        <div className="impacted-head">
          <h3>{SHORT_TITLES[kpiIndex]} by region</h3>
          {parent && (
            <button
              type="button"
              className="impacted-back"
              aria-label={`Back to ${parent}`}
              onClick={() => onSelect(parent)}
            >
              <ArrowLeft size={16} />
              Back
            </button>
          )}
        </div>
        <ul>
          {rows.map(({ name, text }) => (
            <li key={name}>
              <button
                type="button"
                className={geography === name ? "selected" : ""}
                aria-pressed={geography === name}
                onClick={() => onSelect(name)}
              >
                <span>{name}</span>
                <strong>{text}</strong>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
