// Maps readable icon names to the SVG files stored in /public/assets.
export const ICON_FILES = {
  add: "ed552.svg",
  chart: "1f526.svg",
  server: "0b078.svg",
  cloud: "e15b3.svg",
  compass: "76dc1.svg",
  area: "f8158.svg",
  flow: "78116.svg",
  radar: "1aa48.svg",
  gears: "5f6ad.svg",
  group: "2bf0d.svg",
  chevron: "a4f44.svg",
  ai: "bcc88.svg",
  help: "fc074.svg",
  notification: "813f6.svg",
  switcher: "bef7b.svg",
  arrowUp: "9fbf3.svg",
  arrowRight: "963b1.svg",
  radioOn: "e33ee.svg",
  radioOff: "adb93.svg",
  list: "46002.svg",
  download: "7ee7d.svg",
  maximize: "22982.svg",
  emergency: "ca1b7.svg",
  alert: "2bf00.svg",
  critical: "07d2a.svg",
  error: "cc13c.svg",
  warning: "7c2ca.svg",
  notice: "ca1b7.svg",
  info: "2441a.svg",
  overflow: "ee2fa.svg",
  close: "6475c.svg",
  time: "c3b45.svg",
  search: "169ef.svg",
  sparkline: "51e1a.svg",
  gaugeBackground: "91925.svg",
  gaugeValue: "6be83.svg",
} as const

export type IconName = keyof typeof ICON_FILES

// Non-icon artwork (the world map is drawn from src/data/countryShapes.json).
export const IMAGE_FILES = {
  timelineRule: "a0bea.svg",
} as const

export const assetUrl = (file: string) => `${import.meta.env.BASE_URL}assets/${file}`
