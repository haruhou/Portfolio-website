import { useState } from "react"
import GlobalHeader from "./components/GlobalHeader"
import Sidebar from "./components/Sidebar"
import PageControls from "./components/PageControls"
import EventsTimeline from "./components/EventsTimeline"
import EventsTable from "./components/EventsTable"
import SectionHeading from "./components/SectionHeading"
import SummaryTiles from "./components/SummaryTiles"
import StatusBanner from "./components/StatusBanner"
import RegionBreakdown from "./components/RegionBreakdown"
import ProviderCards from "./components/ProviderCards"
import MapPanel, { type Hover } from "./components/MapPanel"
import AvailabilityWidget from "./components/AvailabilityWidget"
import MetricChart from "./components/MetricChart"
import Icon from "./components/Icon"
import {
  SAVED_VIEWS,
  createTimelineEvents,
  getDashboardData,
  geographyPhrase,
  singularOf,
  type Geography,
  type ResourceType,
  type SavedView,
  type SavedViewName,
  type TimeSpan,
} from "./data/dashboard"

export default function App() {
  const [healthOpen, setHealthOpen] = useState(true)
  const [worldImpactOpen, setWorldImpactOpen] = useState(true)
  const [eventsOpen, setEventsOpen] = useState(true)
  const [hoveredEventId, setHoveredEventId] = useState<number | null>(null)
  const [expandedEventId, setExpandedEventId] = useState<number | null>(1)
  const [detailsOpen, setDetailsOpen] = useState(true)
  const [resourceType, setResourceType] = useState<ResourceType>("Networks")
  const [geography, setGeography] = useState<Geography>("Worldwide")
  const [filters, setFilters] = useState<string[]>([])
  const [savedViewsList, setSavedViewsList] = useState<SavedView[]>(SAVED_VIEWS)
  const [savedView, setSavedView] = useState<SavedViewName | "">("")
  const [timeSpan, setTimeSpan] = useState<TimeSpan>("Last 2 hours")
  const [hovered, setHovered] = useState<Hover | null>(null)
  const [selectedKpi, setSelectedKpi] = useState(0)
  // Dismissing a type's outage notification also clears its badge on the tab.
  const [dismissedAlerts, setDismissedAlerts] = useState<ResourceType[]>([])

  const dashboardData = getDashboardData(
    resourceType,
    geography,
    timeSpan,
    filters,
  )
  const timelineEvents = createTimelineEvents(dashboardData)
  const resourceLabel = resourceType.toLowerCase()

  // Changing a filter by hand leaves the saved view, since it no longer matches.
  // The Filters options belong to a resource type, so a new type clears them.
  const changeResourceType = (value: ResourceType) => {
    setResourceType(value)
    setFilters([])
    setSavedView("")
  }

  const changeGeography = (value: Geography) => {
    setGeography(value)
    setSavedView("")
  }

  const changeSavedView = (name: SavedViewName | "") => {
    setSavedView(name)
    const view = savedViewsList.find((item) => item.name === name)
    if (view) {
      setResourceType(view.resourceType)
      setGeography(view.geography)
      setFilters(view.filters ?? [])
    }
  }

  const handleSaveView = (name: string) => {
    const existingIndex = savedViewsList.findIndex((v) => v.name === name)
    const newView: SavedView = {
      name,
      resourceType,
      geography,
      filters: [...filters],
    }
    if (existingIndex >= 0) {
      setSavedViewsList((prev) =>
        prev.map((v, i) => (i === existingIndex ? newView : v)),
      )
    } else {
      setSavedViewsList((prev) => [...prev, newView])
    }
    setSavedView(name)
  }

  const handleUpdateView = (name: string) => {
    const newView: SavedView = {
      name,
      resourceType,
      geography,
      filters: [...filters],
    }
    setSavedViewsList((prev) =>
      prev.map((v) => (v.name === name ? newView : v)),
    )
  }

  const handleRenameView = (oldName: string, newName: string) => {
    setSavedViewsList((prev) =>
      prev.map((v) => (v.name === oldName ? { ...v, name: newName } : v)),
    )
    if (savedView === oldName) {
      setSavedView(newName)
    }
  }

  const handleDeleteView = (name: string) => {
    setSavedViewsList((prev) => prev.filter((v) => v.name !== name))
    if (savedView === name) {
      setSavedView("")
    }
  }

  const toggleFilter = (name: string) => {
    setFilters((prev) =>
      prev.includes(name)
        ? prev.filter((item) => item !== name)
        : [...prev, name],
    )
    setSavedView("")
  }

  const resetAllFilters = () => {
    setResourceType("Networks")
    setGeography("Worldwide")
    setFilters([])
    setSavedView("")
    setTimeSpan("Last 2 hours")
  }

  // Search results: a resource switches the type and filters to just that one.
  const searchResource = (type: ResourceType, name: string) => {
    setResourceType(type)
    setFilters([name])
    setSavedView("")
  }

  const searchNavigate = (id: string) => {
    if (id === "health") setHealthOpen(true)
    else if (id === "world-impact") setWorldImpactOpen(true)
    else if (id === "events") setEventsOpen(true)
    else if (id === "details") setDetailsOpen(true)
    else {
      scrollToWidget(id)
      return
    }
    window.setTimeout(() => {
      document
        .getElementById(id)
        ?.scrollIntoView({ behavior: "smooth", block: "start" })
    }, 0)
  }

  // The widgets live in the details section, so open it first if collapsed.
  // The events section has its own accordion, so open and scroll to it.
  const scrollToWidget = (id: string) => {
    if (id === "widget-events") {
      setEventsOpen(true)
      window.setTimeout(() => {
        document
          .getElementById("events")
          ?.scrollIntoView({ behavior: "smooth", block: "start" })
      }, 0)
      return
    }
    setDetailsOpen(true)
    window.setTimeout(() => {
      document
        .getElementById(id)
        ?.scrollIntoView({ behavior: "smooth", block: "start" })
    }, 0)
  }

  return (
    <div className="app-shell">
      <GlobalHeader />
      <Sidebar />
      <main>
        <PageControls
          resourceType={resourceType}
          geography={geography}
          filters={filters}
          savedView={savedView}
          savedViews={savedViewsList}
          timeSpan={timeSpan}
          onResourceTypeChange={changeResourceType}
          onGeographyChange={changeGeography}
          onFiltersChange={setFilters}
          onSavedViewChange={changeSavedView}
          onSaveView={handleSaveView}
          onUpdateView={handleUpdateView}
          onRenameView={handleRenameView}
          onDeleteView={handleDeleteView}
          onTimeSpanChange={setTimeSpan}
          onResetAllFilters={resetAllFilters}
          dismissedAlerts={dismissedAlerts}
          onSearchResource={searchResource}
          onSearchNavigate={searchNavigate}
        />
        <div className="dashboard-content">
          {/* One notification per resource type that has major incidents. */}
          {!dismissedAlerts.includes(resourceType) && (
            <StatusBanner
              key={resourceType}
              resourceType={resourceType}
              onDismiss={() =>
                setDismissedAlerts((prev) => [...prev, resourceType])
              }
              onView={() => {
                setHealthOpen(true)
                window.setTimeout(() => {
                  document
                    .getElementById("health")
                    ?.scrollIntoView({ behavior: "smooth", block: "start" })
                }, 0)
              }}
            />
          )}
          {/* Global band: not affected by Region. */}
          <section id="health">
            <ProviderCards
              resourceType={resourceType}
              selectedFilters={filters}
              onToggleFilter={toggleFilter}
              title="Health at a glance"
              description={`Across all regions. Select one or more ${resourceLabel} to filter the rest of the dashboard.`}
              expanded={healthOpen}
              onToggle={() => setHealthOpen((open) => !open)}
            />
          </section>

          <section id="world-impact">
            <SectionHeading
              title="World impact"
              description={`Synthetic and real user monitoring observations for ${resourceLabel} ${geographyPhrase(geography)}. The region applies to everything below, except Health at a glance.`}
              expanded={worldImpactOpen}
              onToggle={() => setWorldImpactOpen((open) => !open)}
            />
            {worldImpactOpen && (
              <div className="section-body">
                {/* Scoped by Region, Filters and Timespan. */}
                <div id="overview" className="overview-row">
                  <SummaryTiles
                    items={dashboardData.summary}
                    selected={selectedKpi}
                    onSelect={setSelectedKpi}
                  />
                  <RegionBreakdown
                    kpiIndex={selectedKpi}
                    resourceType={resourceType}
                    geography={geography}
                    timeSpan={timeSpan}
                    filters={filters}
                    onSelect={changeGeography}
                  />
                </div>
                {/* The Applications lens has no RUM data, so the synthetic map fills the row. */}
                <div
                  className={`maps-grid${
                    resourceType === "Applications" ? " maps-grid--single" : ""
                  }`}
                >
                  <MapPanel
                    filters={filters}
                    geography={geography}
                    hovered={hovered}
                    onGeographyChange={changeGeography}
                    onHoveredChange={setHovered}
                    resourceType={resourceType}
                  />
                  {resourceType !== "Applications" && (
                    <MapPanel
                      rum
                      filters={filters}
                      geography={geography}
                      hovered={hovered}
                      onGeographyChange={changeGeography}
                      onHoveredChange={setHovered}
                      resourceType={resourceType}
                    />
                  )}
                </div>
              </div>
            )}
          </section>

          <section id="events">
            <SectionHeading
              title={`Events (${timelineEvents.length})`}
              description="The timeline shows all major events that occurred throughout the selected timespan, such as network outages or drops in performance quality. Hover on an event to see some details about what happened. More information can be found in the data table below."
              expanded={eventsOpen}
              onToggle={() => setEventsOpen((open) => !open)}
            />
            {eventsOpen && (
              <div className="section-body">
                <EventsTimeline
                  events={timelineEvents}
                  highlightedEventIds={expandedEventId !== null ? [expandedEventId] : []}
                  hoveredEventId={hoveredEventId}
                  onSelectEvent={(id) => {
                    setExpandedEventId((prev) => (prev === id ? null : id))
                    window.setTimeout(() => {
                      const rowEl = document.getElementById(`event-row-${id}`)
                      rowEl?.scrollIntoView({ behavior: "smooth", block: "nearest" })
                    }, 50)
                  }}
                  timeSpan={timeSpan}
                />
                <div className="events-details-section">
                  <h3 className="events-details-title">Event details</h3>
                  <EventsTable
                    events={timelineEvents}
                    expandedEventId={expandedEventId}
                    hoveredEventId={hoveredEventId}
                    onToggleExpand={(id) =>
                      setExpandedEventId((prev) => (prev === id ? null : id))
                    }
                    onHoverEvent={setHoveredEventId}
                    resourceType={resourceType}
                    timeSpan={timeSpan}
                  />
                </div>
              </div>
            )}
          </section>

          <section id="details">
            <SectionHeading
              title="Detailed insights"
              description={`Detailed performance, latency, and availability metrics for ${resourceLabel} ${geographyPhrase(geography)}.`}
              expanded={detailsOpen}
              onToggle={() => setDetailsOpen((open) => !open)}
            />
            {detailsOpen && (
              <div className="section-body">
                <div className="details-grid">
                  <AvailabilityWidget
                    resourceType={resourceType}
                    items={dashboardData.availability}
                    value={dashboardData.availabilityValue}
                    focused={dashboardData.focused}
                  />
                  <MetricChart
                    entities={dashboardData.charts.errors.entities}
                    more={dashboardData.charts.errors.more}
                    metric="errors"
                    title={
                      dashboardData.focused
                        ? "Errors"
                        : `Most erroring ${resourceType.toLowerCase()}`
                    }
                  />
                  {(
                    ["availability", "uptime", "performance", "latency"] as const
                  ).map((metric) => (
                    <MetricChart
                      entities={dashboardData.charts[metric].entities}
                      more={dashboardData.charts[metric].more}
                      key={metric}
                      metric={metric}
                    />
                  ))}
                </div>
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  )
}
