import { useState } from "react"
import Icon from "./Icon"
import type { IconName } from "../icons"

const TOOLS: IconName[] = [
  "add",
  "chart",
  "server",
  "cloud",
  "compass",
  "area",
  "flow",
  "radar",
  "gears",
  "group",
]

export default function Sidebar() {
  const [active, setActive] = useState(4)

  return (
    <aside className="sidebar" aria-label="Main tools">
      {TOOLS.map((tool, index) => (
        <button
          aria-label={`Tool ${index + 1}`}
          className={active === index ? "active" : ""}
          key={tool}
          onClick={() => setActive(index)}
        >
          <Icon name={tool} />
        </button>
      ))}
    </aside>
  )
}
