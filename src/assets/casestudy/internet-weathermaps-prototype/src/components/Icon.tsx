import { ICON_FILES, assetUrl, type IconName } from "../icons"

type IconProps = {
  name: IconName
  size?: number
  alt?: string
}

export default function Icon({ name, size = 16, alt = "" }: IconProps) {
  return (
    <img
      alt={alt}
      height={size}
      src={assetUrl(ICON_FILES[name])}
      width={size}
    />
  )
}
