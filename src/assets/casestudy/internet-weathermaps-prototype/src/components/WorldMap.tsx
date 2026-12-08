import { useEffect, useRef, useState } from "react"
import type { MouseEvent, PointerEvent, ReactNode } from "react"
import { IconButton } from "@carbon/react"
import { ZoomIn, ZoomOut, ZoomReset } from "@carbon/react/icons"
import {
  COUNTRY_CODES,
  COUNTRY_SHAPES,
  MAP_VIEW_BOX,
} from "../data/worldMap"

export type CountryPaint = {
  fill: string
  stroke: string
  /** Shown on hover. */
  title: string
}

/** A position on the map, as a percentage of its width and height. */
export type MapPoint = { x: number; y: number }

/**
 * Where the map is zoomed and panned to. Overlays such as tags are positioned
 * with `project`, so they follow the map without being scaled or clipped.
 */
export type MapCamera = {
  /** Map position → position in the visible area (both in %). */
  project: (point: MapPoint) => MapPoint
  /** Whether a projected position is inside the visible area. */
  isVisible: (projected: MapPoint) => boolean
  /** Zooms in on a map position (in %), centring it, up to the maximum. */
  zoomAt: (point: MapPoint) => void
  /** Whether the map can be zoomed in any further. */
  canZoomIn: boolean
}

type WorldMapProps = {
  label: string
  paint: (code: string) => CountryPaint
  /** Country to draw highlighted, e.g. the one under the pointer. */
  highlighted?: string | null
  /** Country the page is filtered to, kept outlined. */
  selected?: string | null
  /** Whether clicking a country does anything. Defaults to yes. */
  isClickable?: (code: string) => boolean
  /** When set, countries respond to the pointer instead of showing a title. */
  onCountryEnter?: (code: string, point: MapPoint) => void
  onCountryLeave?: (code: string) => void
  onCountryClick?: (code: string, point: MapPoint) => void
  /** Overlays such as tags, positioned in percentages of the visible area. */
  children?: (camera: MapCamera) => ReactNode
}

const [minX, minY, width, height] = MAP_VIEW_BOX

const MIN_ZOOM = 1
const MAX_ZOOM = 8
const ZOOM_STEP = 1.5
/** Pointer movement, in px, from which a press counts as a drag, not a click. */
const DRAG_THRESHOLD = 3

type Camera = { zoom: number; tx: number; ty: number }

/**
 * How the map sits in its container before zooming, in % of the container:
 * it keeps its proportions and covers the container, so in a container wider
 * than the map it is cropped top and bottom. `s` is its size, `o` its offset.
 */
type Base = { sx: number; sy: number; ox: number; oy: number }

const MAP_ASPECT = width / height

function baseFor(boxWidth: number, boxHeight: number): Base {
  if (!boxWidth || !boxHeight) return { sx: 1, sy: 1, ox: 0, oy: 0 }
  const mapWidth = Math.max(boxWidth, boxHeight * MAP_ASPECT)
  const sx = mapWidth / boxWidth
  const sy = mapWidth / MAP_ASPECT / boxHeight
  return { sx, sy, ox: (1 - sx) * 50, oy: (1 - sy) * 50 }
}

/** Keeps the map covering the visible area, along one axis. */
const clampOffset = (
  offset: number,
  zoom: number,
  size: number,
  origin: number,
) =>
  Math.min(-origin * zoom, Math.max(100 - (origin + 100 * size) * zoom, offset))

export default function WorldMap({
  label,
  paint,
  highlighted,
  selected,
  isClickable,
  onCountryEnter,
  onCountryLeave,
  onCountryClick,
  children,
}: WorldMapProps) {
  const interactive = Boolean(onCountryEnter || onCountryClick)
  const [camera, setCamera] = useState<Camera>({ zoom: 1, tx: 0, ty: 0 })
  const [box, setBox] = useState({ width: 0, height: 0 })
  const base = baseFor(box.width, box.height)
  const { sx, sy, ox, oy } = base
  const { zoom } = camera
  // The container can resize (e.g. when the second map goes away), so the
  // stored offset is clamped again on every render.
  const tx = clampOffset(camera.tx, zoom, sx, ox)
  const ty = clampOffset(camera.ty, zoom, sy, oy)
  const canvasRef = useRef<HTMLDivElement>(null)
  const dragged = useRef(false)
  const stopDrag = useRef<(() => void) | null>(null)
  // Handlers registered once read the base through a ref.
  const baseRef = useRef(base)
  baseRef.current = base

  useEffect(() => () => stopDrag.current?.(), [])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const observer = new ResizeObserver(([entry]) =>
      setBox({
        width: entry.contentRect.width,
        height: entry.contentRect.height,
      }),
    )
    observer.observe(canvas)
    return () => observer.disconnect()
  }, [])

  /** Pointer position on the map itself (not the zoomed view), as a percentage. */
  const pointOf = (event: MouseEvent<SVGPathElement>): MapPoint => {
    const rect = canvasRef.current!.getBoundingClientRect()
    const cx = ((event.clientX - rect.left) / rect.width) * 100
    const cy = ((event.clientY - rect.top) / rect.height) * 100
    return {
      x: ((cx - tx) / zoom - ox) / sx,
      y: ((cy - ty) / zoom - oy) / sy,
    }
  }

  /** Zooms around the centre of the visible area. */
  const zoomTo = (next: number) =>
    setCamera((current) => {
      const nextZoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, next))
      const ratio = nextZoom / current.zoom
      const { sx, sy, ox, oy } = baseRef.current
      return {
        zoom: nextZoom,
        tx: clampOffset(50 - (50 - current.tx) * ratio, nextZoom, sx, ox),
        ty: clampOffset(50 - (50 - current.ty) * ratio, nextZoom, sy, oy),
      }
    })

  // Trackpad pinch arrives as a wheel event with ctrlKey set, and ctrl/cmd plus
  // the mouse wheel does the same. Two-finger scrolling moves a zoomed-in map.
  // The listener is native because React's wheel handlers can't prevent default.
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const onWheel = (event: WheelEvent) => {
      const rect = canvas.getBoundingClientRect()
      if (event.ctrlKey || event.metaKey) {
        event.preventDefault()
        const delta = Math.max(-30, Math.min(30, event.deltaY))
        setCamera((current) => {
          const nextZoom = Math.min(
            MAX_ZOOM,
            Math.max(MIN_ZOOM, current.zoom * Math.exp(-delta * 0.01)),
          )
          const ratio = nextZoom / current.zoom
          const fx = ((event.clientX - rect.left) / rect.width) * 100
          const fy = ((event.clientY - rect.top) / rect.height) * 100
          const { sx, sy, ox, oy } = baseRef.current
          return {
            zoom: nextZoom,
            tx: clampOffset(fx - (fx - current.tx) * ratio, nextZoom, sx, ox),
            ty: clampOffset(fy - (fy - current.ty) * ratio, nextZoom, sy, oy),
          }
        })
      } else if (zoom > 1) {
        event.preventDefault()
        setCamera((current) => {
          const { sx, sy, ox, oy } = baseRef.current
          return {
            ...current,
            tx: clampOffset(
              current.tx - (event.deltaX / rect.width) * 100,
              current.zoom,
              sx,
              ox,
            ),
            ty: clampOffset(
              current.ty - (event.deltaY / rect.height) * 100,
              current.zoom,
              sy,
              oy,
            ),
          }
        })
      }
    }
    canvas.addEventListener("wheel", onWheel, { passive: false })
    return () => canvas.removeEventListener("wheel", onWheel)
  }, [zoom])

  /** Drag to move the map once it is zoomed in or cropped by its container. */
  const canPan = zoom > 1 || sx > 1.001 || sy > 1.001

  const startDrag = (event: PointerEvent<HTMLDivElement>) => {
    if (!canPan || event.button !== 0 || !canvasRef.current) return
    const rect = canvasRef.current.getBoundingClientRect()
    const start = { x: event.clientX, y: event.clientY, tx, ty }
    dragged.current = false

    const move = (moveEvent: globalThis.PointerEvent) => {
      const dx = moveEvent.clientX - start.x
      const dy = moveEvent.clientY - start.y
      if (Math.hypot(dx, dy) > DRAG_THRESHOLD) dragged.current = true
      setCamera((current) => {
        const { sx, sy, ox, oy } = baseRef.current
        return {
          ...current,
          tx: clampOffset(
            start.tx + (dx / rect.width) * 100,
            current.zoom,
            sx,
            ox,
          ),
          ty: clampOffset(
            start.ty + (dy / rect.height) * 100,
            current.zoom,
            sy,
            oy,
          ),
        }
      })
    }
    const end = () => {
      window.removeEventListener("pointermove", move)
      window.removeEventListener("pointerup", end)
      stopDrag.current = null
      // The click that follows a drag fires before this runs.
      window.setTimeout(() => {
        dragged.current = false
      }, 0)
    }
    window.addEventListener("pointermove", move)
    window.addEventListener("pointerup", end)
    stopDrag.current = end
  }

  const mapCamera: MapCamera = {
    project: ({ x, y }) => ({
      x: (x * sx + ox) * zoom + tx,
      y: (y * sy + oy) * zoom + ty,
    }),
    isVisible: ({ x, y }) => x >= 0 && x <= 100 && y >= 0 && y <= 100,
    canZoomIn: zoom < MAX_ZOOM,
    zoomAt: ({ x, y }) =>
      setCamera((current) => {
        const nextZoom = Math.min(MAX_ZOOM, current.zoom * 2)
        const { sx, sy, ox, oy } = baseRef.current
        return {
          zoom: nextZoom,
          tx: clampOffset(50 - (x * sx + ox) * nextZoom, nextZoom, sx, ox),
          ty: clampOffset(50 - (y * sy + oy) * nextZoom, nextZoom, sy, oy),
        }
      }),
  }

  return (
    <div className="map-stage">
      <div
        className="map-canvas"
        ref={canvasRef}
        style={{ aspectRatio: `${width} / ${height}` }}
      >
        <div
          className={`map-viewport${canPan ? " zoomed" : ""}`}
          onPointerDown={startDrag}
        >
          <div
            className="map-layer"
            style={{ transform: `translate(${tx}%, ${ty}%) scale(${zoom})` }}
          >
            <svg
              aria-label={label}
              className={interactive ? "interactive" : undefined}
              role="img"
              style={{
                left: `${ox}%`,
                top: `${oy}%`,
                width: `${100 * sx}%`,
                height: `${100 * sy}%`,
              }}
              viewBox={`${minX} ${minY} ${width} ${height}`}
            >
              <g strokeWidth={0.5 / zoom}>
                {COUNTRY_CODES.map((code) => {
                  const { fill, stroke, title } = paint(code)
                  const clickable = isClickable ? isClickable(code) : true
                  return (
                    <path
                      d={COUNTRY_SHAPES[code].d}
                      key={code}
                      onClick={
                        onCountryClick && clickable
                          ? (event) => {
                              // Keeps the popover's outside-click handler from closing it.
                              event.stopPropagation()
                              if (dragged.current) return
                              onCountryClick(code, pointOf(event))
                            }
                          : undefined
                      }
                      onMouseEnter={
                        onCountryEnter
                          ? (event) => onCountryEnter(code, pointOf(event))
                          : undefined
                      }
                      onMouseLeave={
                        onCountryLeave ? () => onCountryLeave(code) : undefined
                      }
                      style={{
                        fill,
                        stroke,
                        cursor: clickable ? undefined : "default",
                      }}
                    >
                      {!interactive && <title>{title}</title>}
                    </path>
                  )
                })}
              </g>
              {selected && (
                <path
                  className="country-selected"
                  d={COUNTRY_SHAPES[selected].d}
                  strokeWidth={2 / zoom}
                />
              )}
              {highlighted && (
                <path
                  className="country-highlight"
                  d={COUNTRY_SHAPES[highlighted].d}
                  strokeWidth={1 / zoom}
                />
              )}
            </svg>
          </div>
        </div>
        {children?.(mapCamera)}
        <div className="map-zoom-controls">
          <IconButton
            align="left"
            disabled={zoom >= MAX_ZOOM}
            kind="ghost"
            label="Zoom in"
            onClick={() => zoomTo(zoom * ZOOM_STEP)}
            size="sm"
          >
            <ZoomIn />
          </IconButton>
          <IconButton
            align="left"
            disabled={zoom <= MIN_ZOOM}
            kind="ghost"
            label="Zoom out"
            onClick={() => zoomTo(zoom / ZOOM_STEP)}
            size="sm"
          >
            <ZoomOut />
          </IconButton>
          <IconButton
            align="left"
            disabled={zoom === 1}
            kind="ghost"
            label="Reset zoom"
            onClick={() => setCamera({ zoom: 1, tx: 0, ty: 0 })}
            size="sm"
          >
            <ZoomReset />
          </IconButton>
        </div>
      </div>
    </div>
  )
}
