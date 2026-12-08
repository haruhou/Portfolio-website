import { Dropdown } from "@carbon/react"
import type { Geography } from "../data/dashboard"
import { CONTINENT_NAMES, listCountries } from "../data/worldMap"

/** Dropdown entry. Headings are disabled, so they can't be picked. */
type GeographyItem = { id: string; label: string; disabled?: boolean }

const heading = (label: string): GeographyItem => ({
  id: `heading-${label}`,
  label,
  disabled: true,
})
const option = (label: string): GeographyItem => ({ id: label, label })

// Worldwide, then the continents, then every country.
const GEOGRAPHY_ITEMS: GeographyItem[] = [
  option("Worldwide"),
  heading("Continents"),
  ...CONTINENT_NAMES.map(option),
  heading("Countries"),
  ...listCountries().map((country) => option(country.name)),
]

type RegionSelectProps = {
  geography: Geography
  onGeographyChange: (value: Geography) => void
}

/** The region applies to the whole dashboard; it is chosen from the map section. */
export default function RegionSelect({
  geography,
  onGeographyChange,
}: RegionSelectProps) {
  return (
    <Dropdown
      id="geography"
      type="inline"
      titleText="Region"
      label="Region"
      items={GEOGRAPHY_ITEMS}
      itemToString={(item) => item?.label ?? ""}
      itemToElement={(item) =>
        item.disabled ? (
          <span className="geography-heading">{item.label}</span>
        ) : (
          item.label
        )
      }
      selectedItem={GEOGRAPHY_ITEMS.find((item) => item.id === geography)}
      onChange={({ selectedItem }) => {
        if (selectedItem && !selectedItem.disabled) {
          onGeographyChange(selectedItem.label)
        }
      }}
    />
  )
}
