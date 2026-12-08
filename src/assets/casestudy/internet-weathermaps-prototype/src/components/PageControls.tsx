import { useEffect, useState } from "react"
import {
  Button,
  DismissibleTag,
  Dropdown,
  Modal,
  MultiSelect,
  OverflowMenu,
  OverflowMenuItem,
  Tab,
  TabList,
  Tabs,
  Tag,
  TextInput,
} from "@carbon/react"
import { BookmarkAdd } from "@carbon/icons-react"
import RegionSelect from "./RegionSelect"
import DashboardSearch from "./DashboardSearch"
import { majorIncidentsOf } from "./ProviderCards"
import {
  filterLabelOf,
  RESOURCE_TYPES,
  resourceNamesOf,
  SAVED_VIEWS,
  TIME_SPANS,
  type Geography,
  type ResourceType,
  type SavedView,
  type SavedViewName,
  type TimeSpan,
} from "../data/dashboard"

type PageControlsProps = {
  resourceType: ResourceType
  geography: Geography
  filters: string[]
  savedView: SavedViewName | ""
  savedViews?: SavedView[]
  timeSpan: TimeSpan
  onResourceTypeChange: (value: ResourceType) => void
  onGeographyChange: (value: Geography) => void
  onFiltersChange: (value: string[]) => void
  onSavedViewChange: (value: SavedViewName | "") => void
  onSaveView?: (name: string) => void
  onUpdateView?: (name: string) => void
  onRenameView?: (oldName: string, newName: string) => void
  onDeleteView?: (name: string) => void
  onTimeSpanChange: (value: TimeSpan) => void
  onResetAllFilters: () => void
  /** Resource types whose outage notification was dismissed: no tab badge. */
  dismissedAlerts: ResourceType[]
  onSearchResource: (resourceType: ResourceType, name: string) => void
  onSearchNavigate: (target: string) => void
}

export default function PageControls({
  resourceType,
  geography,
  filters,
  savedView,
  savedViews = SAVED_VIEWS,
  timeSpan,
  onResourceTypeChange,
  onGeographyChange,
  onFiltersChange,
  onSavedViewChange,
  onSaveView,
  onUpdateView,
  onRenameView,
  onDeleteView,
  onTimeSpanChange,
  onResetAllFilters,
  dismissedAlerts,
  onSearchResource,
  onSearchNavigate,
}: PageControlsProps) {
  const [isSaveOpen, setIsSaveOpen] = useState(false)
  const [saveViewName, setSaveViewName] = useState("")
  const [isRenameOpen, setIsRenameOpen] = useState(false)
  const [renameTarget, setRenameTarget] = useState("")
  const [renameValue, setRenameValue] = useState("")
  const hasTags = geography !== "Worldwide" || filters.length > 0

  // The bar stays sticky with the same controls. Only the row of filter tags
  // is dropped once the page is scrolled, so the bar stays one line tall.
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 120)
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  return (
    <>
      <div className="page-title-row">
        <h1>Internet weather</h1>
        <div className="title-actions">
          <div className="filter-bar-search">
            <DashboardSearch
              savedViews={savedViews}
              onSelectResource={onSearchResource}
              onSelectRegion={onGeographyChange}
              onSelectSavedView={onSavedViewChange}
              onNavigate={onSearchNavigate}
            />
          </div>
          <div className="saved-view-controls">
            <div className="saved-view">
              <Dropdown
                id="saved-views"
                type="inline"
                titleText="Saved views"
                label="Choose an option"
                items={savedViews.map((view) => view.name)}
                selectedItem={savedView || null}
                onChange={({ selectedItem }) =>
                  onSavedViewChange(selectedItem ?? "")
                }
              />
            </div>
            {savedView && (
              <OverflowMenu
                aria-label="Active view options"
                iconDescription="Active view options"
                flipped
                size="md"
              >
                <OverflowMenuItem
                  itemText="Update with current filters"
                  onClick={() => onUpdateView?.(savedView)}
                />
                <OverflowMenuItem
                  itemText="Rename view"
                  onClick={() => {
                    setRenameTarget(savedView)
                    setRenameValue(savedView)
                    setIsRenameOpen(true)
                  }}
                />
                <OverflowMenuItem
                  hasDivider
                  isDelete
                  itemText="Delete view"
                  onClick={() => onDeleteView?.(savedView)}
                />
              </OverflowMenu>
            )}
            <Button
              kind="ghost"
              size="md"
              renderIcon={BookmarkAdd}
              onClick={() => {
                setSaveViewName("")
                setIsSaveOpen(true)
              }}
            >
              Save view
            </Button>
          </div>
        </div>
      </div>

      <Modal
        open={isSaveOpen}
        modalHeading="Save current view"
        primaryButtonText="Save"
        secondaryButtonText="Cancel"
        onRequestClose={() => setIsSaveOpen(false)}
        onRequestSubmit={() => {
          if (saveViewName.trim()) {
            onSaveView?.(saveViewName.trim())
            setIsSaveOpen(false)
          }
        }}
      >
        <p style={{ marginBottom: "1rem", color: "#525252", fontSize: "14px" }}>
          Saves current configuration ({resourceType} · {geography}
          {filters.length > 0 ? ` · ${filters.length} filters` : ""}) as a shortcut.
        </p>
        <TextInput
          id="save-view-name"
          labelText="View name"
          placeholder="e.g. Asia Networks Watch"
          value={saveViewName}
          onChange={(e) => setSaveViewName(e.target.value)}
          autoFocus
        />
      </Modal>

      <Modal
        open={isRenameOpen}
        modalHeading="Rename saved view"
        primaryButtonText="Rename"
        secondaryButtonText="Cancel"
        onRequestClose={() => setIsRenameOpen(false)}
        onRequestSubmit={() => {
          if (renameValue.trim() && renameTarget) {
            onRenameView?.(renameTarget, renameValue.trim())
            setIsRenameOpen(false)
          }
        }}
      >
        <TextInput
          id="rename-view-name"
          labelText="New name"
          value={renameValue}
          onChange={(e) => setRenameValue(e.target.value)}
          autoFocus
        />
      </Modal>
      {/* One sticky bar holds everything that narrows the page. */}
      <div className="control-bar">
          <div className="filter-bar">
            {/* A red count on a tab flags resources with an ongoing disruption. */}
            <Tabs
              selectedIndex={RESOURCE_TYPES.indexOf(resourceType)}
              onChange={({ selectedIndex }) =>
                onResourceTypeChange(RESOURCE_TYPES[selectedIndex])
              }
            >
              <TabList contained aria-label="Resource type">
                {RESOURCE_TYPES.map((type) => {
                  const disrupted = dismissedAlerts.includes(type)
                    ? 0
                    : majorIncidentsOf(type).length
                  return (
                    <Tab key={type}>
                      {type}
                      {disrupted > 0 && (
                        <Tag
                          className="tab-alert"
                          type="red"
                          size="sm"
                          title={`${disrupted} major incidents`}
                        >
                          {disrupted}
                          <span className="cds--visually-hidden">
                            {" "}
                            major incidents
                          </span>
                        </Tag>
                      )}
                    </Tab>
                  )
                })}
              </TabList>
            </Tabs>
            <div className="filter-item filter-item--right">
              <RegionSelect
                geography={geography}
                onGeographyChange={onGeographyChange}
              />
            </div>
            <div className="filter-item">
              <Dropdown
                id="timespan"
                type="inline"
                titleText="Timespan"
                label="Timespan"
                items={[...TIME_SPANS]}
                selectedItem={timeSpan}
                onChange={({ selectedItem }) => {
                  if (selectedItem) onTimeSpanChange(selectedItem)
                }}
              />
            </div>
            <div className="filter-item filter-item--wide">
              <MultiSelect
                id="filters"
                key={resourceType}
                type="inline"
                titleText="Filter"
                label={
                  filters.length > 0
                    ? `${filters.length} selected`
                    : filterLabelOf(resourceType)
                }
                items={resourceNamesOf(resourceType)}
                selectedItems={filters}
                onChange={({ selectedItems }) =>
                  onFiltersChange(selectedItems ?? [])
                }
              />
            </div>
          </div>
          {/* Region and objects show here, whichever control set them. */}
          {hasTags && !scrolled && (
            <div className="active-filters" aria-live="polite">
              <span className="active-filters-label">Filtered by</span>
              {geography !== "Worldwide" && (
                <DismissibleTag
                  type="blue"
                  size="md"
                  text={`Region: ${geography}`}
                  onClose={() => onGeographyChange("Worldwide")}
                />
              )}
              {filters.map((name) => (
                <DismissibleTag
                  key={name}
                  type="blue"
                  size="md"
                  text={name}
                  onClose={() =>
                    onFiltersChange(filters.filter((item) => item !== name))
                  }
                />
              ))}
              <Button kind="ghost" size="sm" onClick={onResetAllFilters}>
                Reset
              </Button>
            </div>
          )}
      </div>
    </>
  )
}
