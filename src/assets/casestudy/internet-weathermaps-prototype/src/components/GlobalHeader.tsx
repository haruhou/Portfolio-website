import { useState } from "react"
import Icon from "./Icon"

const NAV_ITEMS = [
  { label: "Home" },
  { label: "Resilience" },
  { label: "Observe", hasMenu: true },
  { label: "Optimize" },
  { label: "Protect" },
  { label: "Workflows" },
  { label: "Data Apps" },
  { label: "Administration", hasMenu: true },
]

export default function GlobalHeader() {
  const [active, setActive] = useState("Observe")

  return (
    <header className="global-header">
      <div className="brand">
        <span>IBM</span> <strong>Concert</strong>
      </div>
      <nav aria-label="Product navigation">
        {NAV_ITEMS.map(({ label, hasMenu }) => (
          <button
            className={active === label ? "active" : ""}
            key={label}
            onClick={() => setActive(label)}
          >
            {label}
            {hasMenu && <span className="small-chevron">⌄</span>}
          </button>
        ))}
      </nav>
      <div className="header-actions">
        <button className="instance">
          Default <span>⌄</span>
        </button>
        <button aria-label="Launch AI">
          <Icon name="ai" size={20} />
        </button>
        <button aria-label="Help">
          <Icon name="help" size={20} />
        </button>
        <button aria-label="Notifications">
          <Icon name="notification" size={20} />
        </button>
        <button className="avatar" aria-label="Profile">
          JD
        </button>
        <button aria-label="App switcher">
          <Icon name="switcher" size={20} />
        </button>
      </div>
    </header>
  )
}
