import { useMemo, useRef, useState } from "react"
import { Search } from "@carbon/react"
import {
  RESOURCE_TYPES,
  resourceNamesOf,
  type Geography,
  type ResourceType,
  type SavedView,
} from "../data/dashboard"
import { CONTINENT_NAMES, listCountries } from "../data/worldMap"

/** Page sections and widgets the search can jump to. */
const SECTIONS = [
  { label: "Health at a glance", target: "health" },
  { label: "World impact", target: "world-impact" },
  { label: "Events", target: "events" },
  { label: "Event details", target: "events" },
  { label: "Detailed insights", target: "details" },
  { label: "Availability", target: "widget-availability-summary" },
  { label: "Errors", target: "widget-errors" },
  { label: "Uptime", target: "widget-uptime" },
  { label: "Performance", target: "widget-performance" },
]

type Result =
  | { kind: "Resource"; label: string; hint: string; resourceType: ResourceType }
  | { kind: "Region"; label: string; hint: string }
  | { kind: "Saved view"; label: string; hint: string }
  | { kind: "Section"; label: string; hint: string; target: string }

const GROUP_ORDER: Result["kind"][] = [
  "Resource",
  "Region",
  "Saved view",
  "Section",
]
const MAX_PER_GROUP = 4

/** Names are matched on the words they start with first, then anywhere. */
function score(label: string, query: string): number {
  const text = label.toLowerCase()
  if (text.startsWith(query)) return 0
  if (text.split(/[\s-]+/).some((word) => word.startsWith(query))) return 1
  return text.includes(query) ? 2 : -1
}

type DashboardSearchProps = {
  savedViews: SavedView[]
  onSelectResource: (resourceType: ResourceType, name: string) => void
  onSelectRegion: (region: Geography) => void
  onSelectSavedView: (name: string) => void
  onNavigate: (target: string) => void
}

/** Searches resources, regions, saved views and page sections in one box. */
export default function DashboardSearch({
  savedViews,
  onSelectResource,
  onSelectRegion,
  onSelectSavedView,
  onNavigate,
}: DashboardSearchProps) {
  const [query, setQuery] = useState("")
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const wrapperRef = useRef<HTMLDivElement>(null)

  const catalog = useMemo<Result[]>(
    () => [
      ...RESOURCE_TYPES.flatMap((type) =>
        resourceNamesOf(type).map(
          (name): Result => ({
            kind: "Resource",
            label: name,
            hint: type,
            resourceType: type,
          }),
        ),
      ),
      ...["Worldwide", ...CONTINENT_NAMES].map(
        (name): Result => ({
          kind: "Region",
          label: name,
          hint: name === "Worldwide" ? "Region" : "Continent",
        }),
      ),
      ...listCountries().map(
        (country): Result => ({
          kind: "Region",
          label: country.name,
          hint: "Country",
        }),
      ),
      ...SECTIONS.map(
        (section): Result => ({
          kind: "Section",
          label: section.label,
          hint: "Go to section",
          target: section.target,
        }),
      ),
    ],
    [],
  )

  const results = useMemo(() => {
    const text = query.trim().toLowerCase()
    if (!text) return []
    const all: Result[] = [
      ...catalog,
      ...savedViews.map(
        (view): Result => ({
          kind: "Saved view",
          label: view.name,
          hint: `${view.resourceType} · ${view.geography}`,
        }),
      ),
    ]
    return GROUP_ORDER.flatMap((kind) =>
      all
        .filter((item) => item.kind === kind)
        .map((item) => ({ item, rank: score(item.label, text) }))
        .filter(({ rank }) => rank >= 0)
        .sort((a, b) => a.rank - b.rank || a.item.label.localeCompare(b.item.label))
        .slice(0, MAX_PER_GROUP)
        .map(({ item }) => item),
    )
  }, [query, catalog, savedViews])

  const choose = (result: Result) => {
    if (result.kind === "Resource") {
      onSelectResource(result.resourceType, result.label)
    } else if (result.kind === "Region") {
      onSelectRegion(result.label)
    } else if (result.kind === "Saved view") {
      onSelectSavedView(result.label)
    } else {
      onNavigate(result.target)
    }
    setQuery("")
    setOpen(false)
  }

  const showPanel = open && query.trim().length > 0
  const activeIndex = Math.min(active, Math.max(results.length - 1, 0))

  return (
    <div
      className="dashboard-search"
      ref={wrapperRef}
      onBlur={(event) => {
        if (!wrapperRef.current?.contains(event.relatedTarget as Node | null)) {
          setOpen(false)
        }
      }}
    >
      <Search
        size="md"
        labelText="Search dashboard"
        placeholder="Search resources, regions, views"
        closeButtonLabelText="Clear search"
        value={query}
        role="combobox"
        aria-expanded={showPanel}
        aria-controls="dashboard-search-results"
        onChange={(event: { target: { value: string } }) => {
          setQuery(event.target.value)
          setActive(0)
          setOpen(true)
        }}
        onClear={() => {
          setQuery("")
          setOpen(false)
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={(event: React.KeyboardEvent) => {
          if (event.key === "Escape") {
            setOpen(false)
          } else if (event.key === "ArrowDown" && results.length > 0) {
            event.preventDefault()
            setOpen(true)
            setActive((activeIndex + 1) % results.length)
          } else if (event.key === "ArrowUp" && results.length > 0) {
            event.preventDefault()
            setActive((activeIndex - 1 + results.length) % results.length)
          } else if (event.key === "Enter" && showPanel && results[activeIndex]) {
            event.preventDefault()
            choose(results[activeIndex])
          }
        }}
      />
      {showPanel && (
        <div
          className="search-results"
          id="dashboard-search-results"
          role="listbox"
          aria-label="Search results"
        >
          {results.length === 0 ? (
            <p className="search-empty">No results for “{query.trim()}”</p>
          ) : (
            GROUP_ORDER.map((kind) => {
              const group = results.filter((result) => result.kind === kind)
              if (group.length === 0) return null
              return (
                <div key={kind} role="group" aria-label={kind}>
                  <div className="search-group">{kind}</div>
                  {group.map((result) => {
                    const index = results.indexOf(result)
                    return (
                      <button
                        key={`${kind}-${result.label}-${result.hint}`}
                        type="button"
                        role="option"
                        aria-selected={index === activeIndex}
                        className={`search-option${
                          index === activeIndex ? " search-option--active" : ""
                        }`}
                        onMouseEnter={() => setActive(index)}
                        onMouseDown={(event) => event.preventDefault()}
                        onClick={() => choose(result)}
                      >
                        <span>{result.label}</span>
                        <small>{result.hint}</small>
                      </button>
                    )
                  })}
                </div>
              )
            })
          )}
        </div>
      )}
    </div>
  )
}
