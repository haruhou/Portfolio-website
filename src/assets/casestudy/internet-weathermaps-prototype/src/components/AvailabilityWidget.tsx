import DataSourceTag from "./DataSourceTag"
import Icon from "./Icon"
import { singularOf, type NamedValue, type ResourceType } from "../data/dashboard"

type AvailabilityWidgetProps = {
  resourceType: ResourceType
  items: NamedValue[]
  value: number
  /** 1–3 resources selected: list them instead of ranking the worst. */
  focused?: boolean
}

export default function AvailabilityWidget({
  resourceType,
  items,
  value,
  focused = false,
}: AvailabilityWidgetProps) {
  const singular = singularOf(resourceType)

  return (
    <section
      className="widget availability-widget"
      id="widget-availability-summary"
    >
      <header className="widget-header">
        <div>
          <h3>{singular} availability</h3>
          <p>
            Average {singular.toLowerCase()} availability has reached a
            critical level.
          </p>
        </div>
        <div>
          <DataSourceTag source="Synthetics" />
          <button aria-label="More options">
            <Icon name="overflow" />
          </button>
        </div>
      </header>
      <div className="availability-content">
        <div className="gauge">
          <Icon name="gaugeBackground" size={171} />
          <svg
            aria-hidden="true"
            className="gauge-value-ring"
            fill="none"
            viewBox="0 0 171 171"
          >
            <circle
              cx="85.5"
              cy="85.5"
              pathLength={100}
              r="83.5"
              stroke="#002D9C"
              strokeDasharray={`${Math.min(Math.max(value, 0), 100)} 100`}
              strokeWidth="4"
              transform="rotate(-90 85.5 85.5)"
            />
          </svg>
          <div>
            <strong>
              {value}
              <span>%</span>
            </strong>
            <small>⌄ −13.37%</small>
          </div>
        </div>
        <div className="availability-bars">
          <p>
            {focused
              ? `Selected ${resourceType.toLowerCase()}`
              : `Most unavailable ${resourceType.toLowerCase()}`}
          </p>
          {items.map(({ name, value: percent }) => (
            <div className="bar-row" key={name}>
              <span>{name}</span>
              <i>
                <b style={{ width: `${percent}%` }} />
              </i>
              <em>{percent}%</em>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
