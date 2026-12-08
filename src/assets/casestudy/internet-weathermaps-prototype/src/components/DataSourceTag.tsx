import { Tag, Tooltip } from "@carbon/react"

export type DataSource = "Synthetics" | "RUM"

const SOURCES: Record<
  DataSource,
  { type: "teal" | "purple"; explanation: string }
> = {
  Synthetics: {
    type: "teal",
    explanation:
      "Synthetic monitoring: scripted tests run from probe locations on a schedule to measure how a resource performs and whether it is available, even when no one is using it.",
  },
  RUM: {
    type: "purple",
    explanation:
      "Real user monitoring: measurements collected from the browsers and devices of real users as they use the resource.",
  },
}

export default function DataSourceTag({ source }: { source: DataSource }) {
  const { type, explanation } = SOURCES[source]

  return (
    <Tooltip align="bottom" label={explanation}>
      <span className="data-source-tag" tabIndex={0}>
        <Tag size="sm" type={type}>
          {source}
        </Tag>
      </span>
    </Tooltip>
  )
}
