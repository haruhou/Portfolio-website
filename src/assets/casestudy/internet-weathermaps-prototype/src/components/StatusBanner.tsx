import { ActionableNotification } from "@carbon/react"
import { majorIncidentsOf } from "./ProviderCards"
import type { ResourceType } from "../data/dashboard"

/** "A", "A and B", "A, B and C". */
const list = (names: string[]) =>
  names.length < 2
    ? names.join("")
    : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`

type StatusBannerProps = {
  resourceType: ResourceType
  onView: () => void
  onDismiss: () => void
}

/**
 * Top-of-page notification, shown only while the selected resource type has
 * major incidents. Render it with `key={resourceType}` so a dismissal does not
 * carry over to another type.
 */
export default function StatusBanner({
  resourceType,
  onView,
  onDismiss,
}: StatusBannerProps) {
  const names = majorIncidentsOf(resourceType).map((item) => item.name)
  if (names.length === 0) return null

  const plural = names.length > 1
  return (
    <ActionableNotification
      className="status-banner"
      kind="error"
      // Not a dialog: it must not take focus or trap it, so the rest of the page stays usable.
      role="status"
      hasFocus={false}
      lowContrast
      inline
      title={plural ? `Outages (${names.length})` : "Outage"}
      subtitle={`${list(names)} ${
        plural ? "are" : "is"
      } currently experiencing major degradations or outages.`}
      actionButtonLabel="View incidents"
      onActionButtonClick={onView}
      onClose={() => {
        onDismiss()
        return false
      }}
    />
  )
}
