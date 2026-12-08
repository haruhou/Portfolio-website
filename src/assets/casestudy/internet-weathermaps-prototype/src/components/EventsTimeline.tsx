import { useState, type PointerEvent } from "react"
import { IMAGE_FILES, assetUrl } from "../icons"
import {
  getTimeLabels,
  type TimelineEvent,
  type TimeSpan,
} from "../data/dashboard"

type EventsTimelineProps = {
  events: TimelineEvent[]
  timeSpan: TimeSpan
  highlightedEventIds?: number[]
  hoveredEventId?: number | null
  onSelectEvent?: (id: number) => void
}

function tooltipAlignment(position: number) {
  if (position < 18) return "align-start"
  if (position > 82) return "align-end"
  return ""
}

export default function EventsTimeline({
  events,
  timeSpan,
  highlightedEventIds = [],
  hoveredEventId = null,
  onSelectEvent,
}: EventsTimelineProps) {
  // Pointer (or focus) position along the track, as a 0–100 percentage.
  const [hoverPosition, setHoverPosition] = useState<number | null>(null)

  const activeEvents =
    hoverPosition !== null
      ? events.filter(
          (event) =>
            hoverPosition >= event.start &&
            hoverPosition <= event.start + event.width,
        )
      : hoveredEventId !== null
      ? events.filter((event) => event.id === hoveredEventId)
      : []

  const tooltipLeft =
    hoverPosition !== null
      ? hoverPosition
      : activeEvents.length > 0
      ? activeEvents[0].start + activeEvents[0].width / 2
      : null

  const trackPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const bounds = event.currentTarget.getBoundingClientRect()
    const position = ((event.clientX - bounds.left) / bounds.width) * 100
    setHoverPosition(Math.max(0, Math.min(100, position)))
  }

  return (
    <div className="events-timeline" aria-label="Event timeline">
      <div className="timeline-content">
        <div
          className="timeline-track"
          onPointerLeave={() => setHoverPosition(null)}
          onPointerMove={trackPointerMove}
          role="list"
        >
          <img
            alt=""
            className="timeline-rule"
            height="1"
            src={assetUrl(IMAGE_FILES.timelineRule)}
            width="1440"
          />
          {events.map((event) => {
            const isHighlighted =
              highlightedEventIds.includes(event.id) ||
              hoveredEventId === event.id

            return (
              <span
                aria-label={`${event.resource}: ${event.cause}`}
                className={`timeline-event ${isHighlighted ? "highlighted" : ""}`}
                key={event.id}
                onBlur={() => setHoverPosition(null)}
                onClick={() => onSelectEvent?.(event.id)}
                onFocus={() => setHoverPosition(event.start + event.width / 2)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault()
                    onSelectEvent?.(event.id)
                  }
                }}
                role="button"
                style={{ left: `${event.start}%`, width: `${event.width}%` }}
                tabIndex={0}
              >
                <i className="timeline-pill" />
              </span>
            )
          })}
          {tooltipLeft !== null && activeEvents.length > 0 && (
            <div
              className={`carbon-multi-tooltip timeline-multi-tooltip ${tooltipAlignment(tooltipLeft)}`}
              role="tooltip"
              style={{ left: `${tooltipLeft}%` }}
            >
              {activeEvents.map((event) => (
                <div className="multi-tooltip-row" key={event.id}>
                  <i aria-hidden="true" />
                  <span className="tooltip-resource">{event.resource}</span>
                  <span className="tooltip-cause">{event.cause}</span>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="timeline-labels">
          {getTimeLabels(timeSpan).map((label) => (
            <span key={label}>{label}</span>
          ))}
        </div>
      </div>
    </div>
  )
}
