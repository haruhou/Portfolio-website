import type { ReactNode } from "react"
import Icon from "./Icon"

type SectionHeadingProps = {
  title: string
  description?: ReactNode
  expanded: boolean
  onToggle: () => void
  actions?: ReactNode
  /** Hyperlinks shown below the description. */
  links?: ReactNode
}

export default function SectionHeading({
  title,
  description,
  expanded,
  onToggle,
  actions,
  links,
}: SectionHeadingProps) {
  return (
    <div className="section-heading">
      <div className="section-heading-text">
        <h2>{title}</h2>
        {description && <p>{description}</p>}
        {links && <div className="section-heading-links">{links}</div>}
      </div>
      {actions && <div className="section-heading-actions">{actions}</div>}
      <button
        type="button"
        aria-expanded={expanded}
        aria-label={`${expanded ? "Collapse" : "Expand"} ${title}`}
        className="section-toggle"
        onClick={onToggle}
      >
        <Icon name="chevron" />
      </button>
    </div>
  )
}
