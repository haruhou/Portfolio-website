export const RESOURCE_TYPES = [
  "Networks",
  "Applications",
  "Infrastructure",
] as const

// Geography filter: "Worldwide", a continent or a country name. The options
// are listed in data/worldMap.ts. `load` scales the mock numbers so the
// dashboard visibly responds to the selection; other countries use 1.
const GEOGRAPHY_LOADS: Record<string, number> = {
  Worldwide: 1.3,
  Africa: 0.85,
  Asia: 1,
  Europe: 0.82,
  "North America": 1.17,
  Oceania: 0.78,
  "South America": 0.9,
  Australia: 0.8,
  Brazil: 0.92,
  Canada: 0.88,
  China: 1.1,
  France: 0.84,
  Germany: 0.86,
  India: 1.05,
  Japan: 0.95,
  Singapore: 0.8,
  "South Africa": 0.83,
  "United Kingdom": 0.87,
  "United States": 1.15,
}
export const TIME_SPANS = [
  "Last 2 hours",
  "Last 6 hours",
  "Last 12 hours",
] as const

export type ResourceType = (typeof RESOURCE_TYPES)[number]
export type Geography = string
export type TimeSpan = (typeof TIME_SPANS)[number]

export type SavedView = {
  name: string
  resourceType: ResourceType
  geography: Geography
  filters?: string[]
}

// Saved views jump the filters to a preset combination.
export const SAVED_VIEWS: SavedView[] = [
  { name: "Asia performance", resourceType: "Networks", geography: "Asia", filters: [] },
  { name: "Availability watch", resourceType: "Applications", geography: "Europe", filters: [] },
]

export type SavedViewName = string

export type NamedValue = { name: string; value: number }
/** Change against the previous period, and whether that change is bad news. */
export type KpiDelta = { text: string; worse: boolean }

export type SummaryItem = {
  title: string
  label: string
  value: string
  delta: KpiDelta
  /** Id of the widget the tile scrolls to when clicked. */
  target: string
}

export type TimelineEvent = {
  id: number
  /** Start position along the timeline, 0–100 (%). */
  start: number
  /** Width along the timeline, 0–100 (%). */
  width: number
  resource: string
  cause: string
}

export type MetricKey =
  | "latency"
  | "performance"
  | "uptime"
  | "availability"
  | "errors"

/** The resources a Detailed insights chart plots, and how many more are in scope. */
export type ChartScope = { entities: string[]; more: number }

export type DashboardData = {
  summary: SummaryItem[]
  /** Per chart: the (up to three) resources it plots, worst first. */
  charts: Record<MetricKey, ChartScope>
  /** 1–3 resources selected: the numbers are theirs, not a ranking. */
  focused: boolean
  eventCount: number
  availability: NamedValue[]
  availabilityValue: number
  /** Resources in scope: the Filters selection, or all of them. */
  resources: string[]
}

type ResourceOption = { name: string; availability: number }

export function vendorOf(name: string): string {
  if (name.includes("Amazon") || name.includes("AWS")) return "Amazon"
  if (name.includes("Google")) return "Google"
  if (name.includes("Microsoft") || name.includes("Azure") || name.includes("365")) return "Microsoft"
  if (name.includes("Cloudflare")) return "Cloudflare"
  if (name.includes("Akamai")) return "Akamai"
  if (name.includes("Fastly")) return "Fastly"
  if (name.includes("CDN77")) return "CDN77"
  if (name.includes("Gcore")) return "Gcore"
  if (name.includes("Salesforce")) return "Salesforce"
  if (name.includes("Workday")) return "Workday"
  if (name.includes("ServiceNow")) return "ServiceNow"
  if (name.includes("GitHub")) return "GitHub"
  if (name.includes("Slack")) return "Slack"
  if (name.includes("Jira") || name.includes("Atlassian")) return "Atlassian"
  if (name.includes("Zoom")) return "Zoom"
  if (name.includes("Cisco") || name.includes("Meraki")) return "Cisco"
  if (name.includes("Juniper")) return "Juniper"
  if (name.includes("Palo Alto")) return "Palo Alto"
  if (name.includes("Fortinet")) return "Fortinet"
  if (name.includes("Arista")) return "Arista"
  if (name.includes("F5")) return "F5"
  if (name.includes("NS1")) return "IBM"
  if (name.includes("Infoblox")) return "Infoblox"
  return name.split(" ")[0] || name
}

type ResourceProfile = {
  singular: string
  /** Placeholder of the Filters dropdown. */
  filterLabel: string
  /** The options of the Filters dropdown, with their base availability (%). */
  resources: ResourceOption[]
  events: number
  latencyMs: number
  errors: number
  uptimeMs: number
}

const NETWORK_RESOURCES: ResourceOption[] = [
  { name: "Amazon Web Services", availability: 73 },
  { name: "Google Cloud Services", availability: 98 },
  { name: "Microsoft Azure", availability: 97 },
  { name: "Cloudflare", availability: 96 },
  { name: "Akamai", availability: 95 },
  { name: "Fastly", availability: 68 },
  { name: "CDN77", availability: 89 },
  { name: "Gcore", availability: 94 },
  { name: "Alibaba Cloud", availability: 96 },
  { name: "Lumen", availability: 97 },
  { name: "Cogent", availability: 96 },
  { name: "Telia", availability: 98 },
  { name: "NTT", availability: 97 },
]

const APPLICATION_RESOURCES: ResourceOption[] = [
  { name: "Salesforce", availability: 72 },
  { name: "Workday", availability: 98 },
  { name: "ServiceNow", availability: 97 },
  { name: "GitHub", availability: 76 },
  { name: "Slack", availability: 96 },
  { name: "Jira", availability: 95 },
  { name: "Zoom", availability: 98 },
  { name: "Microsoft 365", availability: 97 },
  { name: "Box", availability: 96 },
  { name: "Okta", availability: 98 },
  { name: "Dropbox", availability: 96 },
  { name: "Asana", availability: 97 },
  { name: "Notion", availability: 95 },
]

const INFRASTRUCTURE_RESOURCES: ResourceOption[] = [
  { name: "Cisco Meraki", availability: 74 },
  { name: "Juniper Networks", availability: 97 },
  { name: "Palo Alto Networks", availability: 98 },
  { name: "Fortinet", availability: 96 },
  { name: "Arista Networks", availability: 95 },
  { name: "F5 BIG-IP", availability: 69 },
  { name: "NS1 DNS", availability: 99 },
  { name: "Infoblox", availability: 96 },
  { name: "HPE Aruba", availability: 97 },
  { name: "Nokia", availability: 96 },
  { name: "Ciena", availability: 97 },
  { name: "Extreme Networks", availability: 95 },
  { name: "Ubiquiti", availability: 96 },
]

const PROFILES: Record<ResourceType, ResourceProfile> = {
  Networks: {
    singular: "Network",
    filterLabel: "Choose some options",
    resources: NETWORK_RESOURCES,
    events: 23,
    latencyMs: 3758,
    errors: 13,
    uptimeMs: 91,
  },
  Applications: {
    singular: "Application",
    filterLabel: "Choose some options",
    resources: APPLICATION_RESOURCES,
    events: 17,
    latencyMs: 2840,
    errors: 9,
    uptimeMs: 88,
  },
  Infrastructure: {
    singular: "Infrastructure",
    filterLabel: "Choose some options",
    resources: INFRASTRUCTURE_RESOURCES,
    events: 23,
    latencyMs: 3758,
    errors: 13,
    uptimeMs: 91,
  },
}

// Multiplier that makes the mock numbers respond to the time span.
const TIME_SPAN_FACTOR: Record<TimeSpan, number> = {
  "Last 2 hours": 1,
  "Last 6 hours": 1.55,
  "Last 12 hours": 2.1,
}

/** "worldwide" or "in Asia", for use at the end of a sentence. */
export const geographyPhrase = (geography: Geography) =>
  geography === "Worldwide" ? "worldwide" : `in ${geography}`

export const singularOf = (resourceType: ResourceType) =>
  PROFILES[resourceType].singular

/** The options of the Filters dropdown for a resource type. */
export const resourceNamesOf = (resourceType: ResourceType) =>
  PROFILES[resourceType].resources.map((resource) => resource.name)

export const filterLabelOf = (resourceType: ResourceType) =>
  PROFILES[resourceType].filterLabel

const capAvailability = (value: number, factor: number) =>
  Math.min(99, Math.round(value / factor))

/** Stable 0–1 value for a key, so mock numbers don't change on re-render. */
const jitter = (key: string) =>
  ([...key].reduce((t, c) => (t * 31 + c.charCodeAt(0)) >>> 0, 11) % 1000) /
  1000

/** Per-resource mock metrics, so a number belongs to the resource it names. */
function metricsOf(
  item: ResourceOption,
  profile: ResourceProfile,
  factor: number,
) {
  const unhealthy = 1 + (100 - item.availability) / 50
  const spread = (metric: string) => 0.6 + jitter(`${item.name}|${metric}`) * 0.8
  const perItem = (base: number, metric: string) =>
    Math.max(
      1,
      Math.round(base * 0.25 * factor * unhealthy * spread(metric)),
    )
  return {
    item,
    events: perItem(profile.events, "events"),
    errors: perItem(profile.errors, "errors"),
    latency: Math.round(
      profile.latencyMs * factor * 0.5 * unhealthy * spread("latency"),
    ),
    availability: capAvailability(item.availability, factor),
    uptime: Math.min(
      99,
      Math.round(100 - (100 - item.availability) * 0.5 * factor),
    ),
  }
}

/**
 * Each chart plots the three resources in scope that are doing worst on its own
 * metric. With 1–3 resources selected, those are the ones plotted.
 */
function chartsFor(
  inScope: ResourceOption[],
  profile: ResourceProfile,
  factor: number,
): Record<MetricKey, ChartScope> {
  const rows = inScope.map((item) => metricsOf(item, profile, factor))
  const worst = (
    key: "latency" | "availability" | "errors" | "uptime",
    highIsWorse: boolean,
  ): ChartScope => {
    const sorted = [...rows].sort((a, b) =>
      highIsWorse ? b[key] - a[key] : a[key] - b[key],
    )
    return {
      entities: sorted.slice(0, 3).map((row) => row.item.name),
      more: Math.max(0, rows.length - 3),
    }
  }
  return {
    latency: worst("latency", true),
    performance: worst("latency", true),
    availability: worst("availability", false),
    uptime: worst("uptime", false),
    errors: worst("errors", true),
  }
}

/** Mock change against the previous period, stable for a given scope. */
function deltaFor(
  key: string,
  higherIsWorse: boolean,
  timeSpan: TimeSpan,
): KpiDelta {
  const seed = [...key].reduce((t, c) => (t * 31 + c.charCodeAt(0)) >>> 0, 7)
  const magnitude = 2 + (seed % 19)
  const up = (seed >> 5) % 2 === 0
  const hours = timeSpan.match(/\d+/)?.[0] ?? "2"
  return {
    text: `${up ? "+" : "−"}${magnitude}% vs previous ${hours}h`,
    worse: up === higherIsWorse,
  }
}

export function getDashboardData(
  resourceType: ResourceType,
  geography: Geography,
  timeSpan: TimeSpan,
  filters: string[],
): DashboardData {
  const profile = PROFILES[resourceType]
  const load = GEOGRAPHY_LOADS[geography] ?? 1
  const factor = load * TIME_SPAN_FACTOR[timeSpan]

  // Selecting resources narrows everything to them; none selected means all.
  const selected = profile.resources.filter((item) =>
    filters.includes(item.name),
  )
  const inScope = selected.length > 0 ? selected : profile.resources
  const share = inScope.length / profile.resources.length

  const events = Math.max(1, Math.round(profile.events * factor * share))
  const errors = Math.max(1, Math.round(profile.errors * factor * share))
  const latency = Math.round(profile.latencyMs * factor)
  const uptime = Math.round(profile.uptimeMs * factor)

  const byAvailability = [...inScope].sort(
    (a, b) => a.availability - b.availability,
  )
  const average =
    inScope.reduce((sum, item) => sum + item.availability, 0) / inScope.length

  const plural = resourceType.toLowerCase()
  const singular = profile.singular.toLowerCase()
  const scope = `${resourceType}|${geography}|${timeSpan}|${filters.join(",")}`

  // With 1–3 resources "most degraded" is meaningless, so the cards report the
  // selection's own numbers. One resource gets plain metrics; two or three
  // keep the ranking cards, picked from real per-resource values.
  if (selected.length > 0 && selected.length <= 3) {
    const rows = selected.map((item) => metricsOf(item, profile, factor))
    const events = rows.reduce((sum, row) => sum + row.events, 0)
    const errors = rows.reduce((sum, row) => sum + row.errors, 0)
    const pick = (better: (a: number, b: number) => boolean, key: "latency" | "availability" | "errors" | "uptime") =>
      rows.reduce((best, row) => (better(row[key], best[key]) ? row : best))
    const single = rows.length === 1
    const of = (name: string) => (single ? name : `${name} · of ${rows.length} selected`)
    const slowest = pick((a, b) => a > b, "latency")
    const lowestAvailability = pick((a, b) => a < b, "availability")
    const mostErrors = pick((a, b) => a > b, "errors")
    const lowestUptime = pick((a, b) => a < b, "uptime")

    return {
      focused: true,
      charts: chartsFor(inScope, profile, factor),
      summary: [
        {
          title: single ? "Events" : "Number of events",
          label: single ? "Total events" : `Total events across ${rows.length} ${plural}`,
          value: `${events}`,
          delta: deltaFor(`${scope}|0`, true, timeSpan),
          target: "widget-events",
        },
        {
          title: single ? "Latency" : "Most degraded performance",
          label: single ? "Average response time" : of(slowest.item.name),
          value: `${slowest.latency}ms`,
          delta: deltaFor(`${scope}|1`, true, timeSpan),
          target: "widget-performance",
        },
        {
          title: single ? "Availability" : "Most degraded availability",
          label: single ? "Average availability" : of(lowestAvailability.item.name),
          value: `${lowestAvailability.availability}%`,
          delta: deltaFor(`${scope}|2`, false, timeSpan),
          target: "widget-availability-summary",
        },
        {
          title: single ? "Errors" : `Most erroring ${singular}`,
          label: single ? "Total errors" : of(mostErrors.item.name),
          value: `${single ? errors : mostErrors.errors}`,
          delta: deltaFor(`${scope}|3`, true, timeSpan),
          target: "widget-errors",
        },
        {
          title: single ? "Uptime" : "Worst uptime percentage",
          label: single ? "Uptime percentage" : of(lowestUptime.item.name),
          value: `${lowestUptime.uptime}%`,
          delta: deltaFor(`${scope}|4`, false, timeSpan),
          target: "widget-uptime",
        },
      ],
      eventCount: Math.max(1, Math.min(8, Math.ceil(events / 4))),
      availability: byAvailability.slice(0, 5).map(({ name, availability }) => ({
        name,
        value: capAvailability(availability, factor),
      })),
      availabilityValue: capAvailability(average, factor),
      resources: inScope.map((item) => item.name),
    }
  }

  const degradedItem = inScope.find(
    (r) =>
      r.name === "Fastly" ||
      r.name === "Salesforce" ||
      r.name === "Cisco Meraki",
  ) || inScope[0]

  const degradedAvailabilityItem = byAvailability.find(
    (r) =>
      r.name === "CDN77" ||
      r.name === "GitHub" ||
      r.name === "F5 BIG-IP",
  ) || byAvailability[0]

  const erroringItem = inScope.find(
    (r) =>
      r.name === "Gcore" ||
      r.name === "Workday" ||
      r.name === "Juniper Networks",
  ) || inScope[1 % inScope.length]

  const worstUptimeItem = inScope.find(
    (r) =>
      r.name === "Cloudflare" ||
      r.name === "Microsoft 365" ||
      r.name === "Fortinet",
  ) || inScope[2 % inScope.length]

  return {
    focused: false,
    charts: chartsFor(inScope, profile, factor),
    summary: [
      {
        title: "Number of events",
        label: `Total ${plural} events`,
        value: `${events}`,
        delta: deltaFor(`${scope}|0`, true, timeSpan),
        target: "widget-events",
      },
      {
        title: "Most degraded performance",
        label: degradedItem.name,
        value: `${latency}ms`,
        delta: deltaFor(`${scope}|1`, true, timeSpan),
        target: "widget-performance",
      },
      {
        title: "Most degraded availability",
        label: degradedAvailabilityItem.name,
        value: `${capAvailability(degradedAvailabilityItem.availability, factor)}%`,
        delta: deltaFor(`${scope}|2`, false, timeSpan),
        target: "widget-availability-summary",
      },
      {
        title: `Most erroring ${singular}`,
        label: erroringItem.name,
        value: `${errors}`,
        delta: deltaFor(`${scope}|3`, true, timeSpan),
        target: "widget-errors",
      },
      {
        title: "Worst uptime percentage",
        label: worstUptimeItem.name,
        value: `${uptime}%`,
        delta: deltaFor(`${scope}|4`, false, timeSpan),
        target: "widget-uptime",
      },
    ],
    eventCount: Math.max(1, Math.min(8, Math.ceil(events / 4))),
    availability: byAvailability.slice(0, 5).map(({ name, availability }) => ({
      name,
      value: capAvailability(availability, factor),
    })),
    availabilityValue: capAvailability(average, factor),
    resources: inScope.map((item) => item.name),
  }
}

/** Why an event was raised. The maps split these between their two views. */
export const EVENT_CAUSES = [
  "Latency exceeded threshold",
  "Uptime percentage degraded",
  "Availability dropped below target",
  "Error rate exceeded threshold",
]

export function createTimelineEvents(data: DashboardData): TimelineEvent[] {
  return Array.from({ length: data.eventCount }, (_, index) => {
    const start = (index * 13 + (index % 3) * 5) % 84
    const duration = 8 + ((index * 7) % 18)

    return {
      id: index + 1,
      start,
      width: Math.min(duration, 100 - start),
      resource: data.resources[index % data.resources.length],
      cause: EVENT_CAUSES[index % EVENT_CAUSES.length],
    }
  })
}

/** Hour labels for the timeline axis, ending at 22:00. */
export function getTimeLabels(timeSpan: TimeSpan): string[] {
  const hours = Number(timeSpan.match(/\d+/)?.[0] ?? 2)
  const step = hours > 6 ? 2 : 1
  const endHour = 22

  return Array.from({ length: Math.floor(hours / step) + 1 }, (_, index) => {
    const hour = (endHour - hours + index * step + 24) % 24
    return `${String(hour).padStart(2, "0")}:00`
  })
}
