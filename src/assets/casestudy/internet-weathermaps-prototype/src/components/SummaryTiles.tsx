import type { SummaryItem } from "../data/dashboard"

type SummaryTilesProps = {
  items: SummaryItem[]
  selected: number
  onSelect: (index: number) => void
}

/** Clicking a card picks the KPI shown in the region list beside it. */
export default function SummaryTiles({
  items,
  selected,
  onSelect,
}: SummaryTilesProps) {
  return (
    <div className="summary-grid">
      {items.slice(0, 5).map(({ title, label, value, delta }, index) => (
        <div
          className={`summary-card ${selected === index ? "selected" : ""}`}
          key={title}
        >
          <button
            type="button"
            className="summary-select"
            aria-pressed={selected === index}
            onClick={() => onSelect(index)}
          >
            <span className="summary-title">{title}</span>
            <span className="summary-value">{value}</span>
            <span className="summary-label">{label}</span>
            <span
              className={`summary-delta ${delta.worse ? "worse" : "better"}`}
            >
              {delta.text}
            </span>
          </button>
        </div>
      ))}
    </div>
  )
}
