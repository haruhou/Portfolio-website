import { Fragment, useEffect } from "react"
import {
  DataTable,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableExpandHeader,
  TableExpandRow,
  TableExpandedRow,
  TableHead,
  TableHeader,
  TableRow,
} from "@carbon/react"
import Icon from "./Icon"
import { LinePlot, type ChartMetric } from "./MetricChart"
import { SEVERITIES } from "../data/worldMap"
import {
  EVENT_CAUSES,
  singularOf,
  vendorOf,
  type ResourceType,
  type TimeSpan,
  type TimelineEvent,
} from "../data/dashboard"

const HEADERS = [
  { key: "severity", header: "Severity" },
  { key: "resource", header: "Resource name" },
  { key: "vendor", header: "Vendor" },
  { key: "duration", header: "Event duration" },
  { key: "begin", header: "Beginning" },
  { key: "end", header: "Finished" },
  { key: "summary", header: "Summary" },
]


/** The timeline window ends at 22:00 and covers the selected time span. */
function eventTimes(event: TimelineEvent, timeSpan: TimeSpan) {
  const hours = Number(timeSpan.match(/\d+/)?.[0] ?? 2)
  const windowStart = (22 - hours) * 60
  const begin = Math.round(windowStart + (event.start / 100) * hours * 60)
  const minutes = Math.max(1, Math.round((event.width / 100) * hours * 60))
  const clock = (total: number) => {
    const wrapped = (total + 24 * 60) % (24 * 60)
    const hh = String(Math.floor(wrapped / 60)).padStart(2, "0")
    const mm = String(wrapped % 60).padStart(2, "0")
    return `${hh}:${mm}`
  }
  const duration =
    minutes >= 60
      ? `${Math.floor(minutes / 60)} h${minutes % 60 ? ` ${minutes % 60} min` : ""}`
      : `${minutes} min`

  return { begin: clock(begin), end: clock(begin + minutes), duration }
}

type EventsTableProps = {
  events: TimelineEvent[]
  resourceType: ResourceType
  timeSpan: TimeSpan
  hoveredEventId?: number | null
  expandedEventId?: number | null
  onHoverEvent?: (id: number | null) => void
  onToggleExpand?: (id: number) => void
}

export default function EventsTable({
  events,
  resourceType,
  timeSpan,
  hoveredEventId,
  expandedEventId,
  onHoverEvent,
  onToggleExpand,
}: EventsTableProps) {
  const rows = events.map((event) => {
    const { begin, end, duration } = eventTimes(event, timeSpan)
    return {
      id: String(event.id),
      isExpanded: expandedEventId === event.id,
      severity: SEVERITIES[(event.id * 3) % SEVERITIES.length].label,
      resource: event.resource,
      vendor: vendorOf(event.resource),
      type: singularOf(resourceType),
      duration: `${duration.includes("min") ? duration.replace("min", "minutes") : duration}`,
      begin,
      end,
      summary: `Availability degraded to ${85 + ((event.id * 7) % 10)}% across ${4 + (event.id % 4)} different regions`,
    }
  })

  return (
    <div className="events-table-wrapper">
      <DataTable
        headers={HEADERS}
        rows={rows}
        key={expandedEventId !== null && expandedEventId !== undefined ? String(expandedEventId) : "none"}
      >
        {({
          rows: tableRows,
          headers,
          getHeaderProps,
          getRowProps,
          getExpandedRowProps,
          getExpandHeaderProps,
          getTableProps,
          getCellProps,
        }) => {
          return (
          <TableContainer>
            <Table {...getTableProps()} aria-label="Events table">
              <TableHead>
                <TableRow>
                  <TableExpandHeader {...getExpandHeaderProps()} enableToggle={false} />
                  {headers.map((header) => (
                    <TableHeader {...getHeaderProps({ header })}>
                      {header.header}
                    </TableHeader>
                  ))}
                </TableRow>
              </TableHead>
              <TableBody>
                {tableRows.map((row) => {
                  const source = rows.find((item) => item.id === row.id)
                  const isRowExpanded = expandedEventId === Number(row.id)
                  return (
                    <Fragment key={row.id}>
                      <TableExpandRow
                        {...getRowProps({ row })}
                        id={`event-row-${row.id}`}
                        isExpanded={isRowExpanded}
                        onExpand={() => onToggleExpand?.(Number(row.id))}
                        className={hoveredEventId === Number(row.id) ? "row-highlighted" : ""}
                        onMouseEnter={() => onHoverEvent?.(Number(row.id))}
                        onMouseLeave={() => onHoverEvent?.(null)}
                      >
                        {row.cells.map((cell) => {
                          const severity = SEVERITIES.find(
                            (item) => item.label === cell.value,
                          )
                          return (
                            <TableCell {...getCellProps({ cell })}>
                              {cell.info.header === "severity" && severity ? (
                                <span className="severity-cell">
                                  <Icon name={severity.icon} />
                                  {severity.label}
                                </span>
                              ) : (
                                cell.value
                              )}
                            </TableCell>
                          )
                        })}
                      </TableExpandRow>
                      <TableExpandedRow
                        colSpan={headers.length + 1}
                        {...getExpandedRowProps({ row })}
                      >
                        {source && (
                          <div className="events-table-expanded">
                            <div className="expanded-chart-header">
                              <h4>Availability time chart</h4>
                              <div className="expanded-chart-actions">
                                <button type="button" aria-label="Table view">
                                  <Icon name="list" size={16} />
                                </button>
                                <button type="button" aria-label="Maximize">
                                  <Icon name="maximize" size={16} />
                                </button>
                                <button type="button" aria-label="More options">
                                  <Icon name="overflow" size={16} />
                                </button>
                              </div>
                            </div>
                            <LinePlot
                              entities={[source.resource]}
                              label={`Availability time chart for ${source.resource}`}
                              metric="availability"
                            />
                          </div>
                        )}
                      </TableExpandedRow>
                    </Fragment>
                  )
                })}
              </TableBody>
            </Table>
          </TableContainer>
          )
        }}
      </DataTable>
    </div>
  )
}
