import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Theme, Toggle } from "@carbon/react";
import { Ruler } from "@carbon/icons-react";
import { px, spacing } from "./DevInspector";

// Regions that get an outline, a name tag and padding/gap measurements.
const regions: { selector: string; label: string }[] = [
  { selector: ".cds--header", label: "Header" },
  { selector: ".concert-rail", label: "Side rail" },
  { selector: ".page-header", label: "Page header" },
  { selector: ".breadcrumb-bar", label: "Breadcrumb bar" },
  { selector: ".title-bar", label: "Title bar" },
  { selector: ".table-region", label: "Content" },
  { selector: ".empty-collectors", label: "Empty state" },
  { selector: ".cds--table-toolbar", label: "Toolbar" },
  { selector: ".cds--pagination", label: "Pagination" },
  { selector: ".filter-flyout", label: "Filter flyout" },
  { selector: ".tearsheet-shell", label: "Tearsheet" },
  { selector: ".tearsheet-header", label: "Tearsheet header" },
  { selector: ".tearsheet-rail", label: "Step rail" },
  { selector: ".tearsheet-content", label: "Tearsheet content" },
  { selector: ".tearsheet-footer", label: "Tearsheet footer" },
  { selector: ".cds--modal-container", label: "Modal" },
  { selector: ".cds--modal-header", label: "Modal header" },
  { selector: ".cds--modal-content", label: "Modal content" },
  { selector: ".collector-fields", label: "Fields" },
  { selector: ".create-collector-fields", label: "Fields" },
  { selector: ".tearsheet-section", label: "Section" },
];

// Extra containers that only need gap measurements.
const gapOnly = [
  ".title-actions",
  ".filter-flyout-body",
  ".deployment-command-sections",
  ".editable-command",
  ".cds--stack-vertical",
  ".cds--stack-horizontal",
  ".move-devices-fields",
];

// Figma layout grid: 16 columns, 32px gutter, 32px offset. In Figma the columns are a fixed 62px
// at a 1584px viewport, which is a 48px rail + 32px margin on the left and a 32px margin on the
// right. Here the columns are fluid so the grid spans the whole page at any viewport width.
// Column counts follow Carbon's grid: 16 from lg, 8 from md, 4 below.
const grid = { gutter: 32, margin: 32 };

const gridFor = (viewportWidth: number) => {
  const rail = document.querySelector(".concert-rail");
  const railWidth = rail && isVisible(rail) ? rail.getBoundingClientRect().width : 0;
  const count = viewportWidth >= 1056 ? 16 : viewportWidth >= 672 ? 8 : 4;
  const start = railWidth + grid.margin;
  const span = viewportWidth - start - grid.margin;
  const width = (span - (count - 1) * grid.gutter) / count;
  return { count, start, width };
};

const breakpoints = [
  { name: "max", min: 1584 },
  { name: "xlg", min: 1312 },
  { name: "lg", min: 1056 },
  { name: "md", min: 672 },
  { name: "sm", min: 320 },
  { name: "base", min: 0 },
] as const;

type Box = { height: number; left: number; top: number; width: number };
type Strip = Box & { kind: "padding" | "gap"; label: string };
type Region = Box & { label: string };
type Annotation = Box & { label: string; orientation: "h" | "v" };

type Scan = {
  annotations: Annotation[];
  regions: Region[];
  strips: Strip[];
};

const toBox = (rect: DOMRect): Box => ({
  height: rect.height,
  left: rect.left,
  top: rect.top,
  width: rect.width,
});

// "05" for $spacing-05, "13px" when the value is not a spacing token.
const shortLabel = (value: number) => {
  const token = spacing(value);
  return token.startsWith("$spacing-") ? token.slice("$spacing-".length) : token;
};

const isVisible = (el: Element) => {
  const rect = el.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) return false;
  const style = getComputedStyle(el);
  return style.display !== "none" && style.visibility !== "hidden";
};

const paddingStrips = (el: Element): Strip[] => {
  const style = getComputedStyle(el);
  const rect = el.getBoundingClientRect();
  const top = px(style.paddingTop);
  const right = px(style.paddingRight);
  const bottom = px(style.paddingBottom);
  const left = px(style.paddingLeft);
  const strips: Strip[] = [];
  const add = (box: Box, value: number) => {
    if (value > 0 && box.width > 0 && box.height > 0) {
      strips.push({ ...box, kind: "padding", label: shortLabel(value) });
    }
  };
  add({ height: top, left: rect.left, top: rect.top, width: rect.width }, top);
  add({ height: bottom, left: rect.left, top: rect.bottom - bottom, width: rect.width }, bottom);
  add(
    { height: rect.height - top - bottom, left: rect.left, top: rect.top + top, width: left },
    left,
  );
  add(
    {
      height: rect.height - top - bottom,
      left: rect.right - right,
      top: rect.top + top,
      width: right,
    },
    right,
  );
  return strips;
};

// Gaps are found by measuring the space between sibling boxes and keeping only spaces that match
// the container's computed gap, so this works for flex, grid and Carbon's Stack alike.
const gapStrips = (el: Element): Strip[] => {
  const style = getComputedStyle(el);
  if (!/flex|grid/.test(style.display)) return [];
  const rowGap = px(style.rowGap);
  const columnGap = px(style.columnGap);
  if (!rowGap && !columnGap) return [];

  const children = [...el.children]
    .filter((child) => {
      const childStyle = getComputedStyle(child);
      return (
        childStyle.position !== "absolute" && childStyle.position !== "fixed" && isVisible(child)
      );
    })
    .slice(0, 12)
    .map((child) => child.getBoundingClientRect());

  const strips: Strip[] = [];
  for (let i = 0; i < children.length; i++) {
    for (let j = i + 1; j < children.length; j++) {
      const a = children[i];
      const b = children[j];
      const overlapX = Math.min(a.right, b.right) - Math.max(a.left, b.left);
      const overlapY = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
      const below = b.top - a.bottom;
      const beside = b.left - a.right;
      if (rowGap && overlapX > 0 && Math.abs(below - rowGap) <= 1.5) {
        strips.push({
          height: below,
          kind: "gap",
          label: shortLabel(rowGap),
          left: Math.max(a.left, b.left),
          top: a.bottom,
          width: overlapX,
        });
      } else if (columnGap && overlapY > 0 && Math.abs(beside - columnGap) <= 1.5) {
        strips.push({
          height: overlapY,
          kind: "gap",
          label: shortLabel(columnGap),
          left: a.right,
          top: Math.max(a.top, b.top),
          width: beside,
        });
      }
    }
  }
  return strips;
};

const scan = (): Scan => {
  const result: Scan = { annotations: [], regions: [], strips: [] };
  const seen = new Set<Element>();

  // When a tearsheet is open, only it and the space around it are measured. The page behind it
  // is not relevant to whoever is inspecting the tearsheet.
  const shell = document.querySelector(".tearsheet-shell");
  const tearsheet = shell && isVisible(shell) ? shell : null;

  const query = (selector: string): Element[] => {
    if (!tearsheet) return [...document.querySelectorAll(selector)];
    return [
      ...(tearsheet.matches(selector) ? [tearsheet] : []),
      ...tearsheet.querySelectorAll(selector),
    ];
  };

  const skip = (el: Element) =>
    seen.has(el) ||
    el.closest(".dev-layout, .dev-inspector, .dev-notes, .dt-dock") ||
    !isVisible(el);

  for (const { label, selector } of regions) {
    query(selector).forEach((el) => {
      if (skip(el)) return;
      seen.add(el);
      result.regions.push({ ...toBox(el.getBoundingClientRect()), label });
      result.strips.push(...paddingStrips(el), ...gapStrips(el));
    });
  }

  query(gapOnly.join(",")).forEach((el) => {
    if (skip(el)) return;
    seen.add(el);
    result.strips.push(...gapStrips(el));
  });

  // Space around the tearsheet (size guide): offset from the top, side margins and max width.
  if (tearsheet) {
    const rect = tearsheet.getBoundingClientRect();
    const around = (box: Box, value: number) => {
      if (value > 0 && box.width > 0 && box.height > 0) {
        result.strips.push({ ...box, kind: "gap", label: shortLabel(Math.round(value)) });
      }
    };
    around({ height: rect.top, left: rect.left, top: 0, width: rect.width }, rect.top);
    around({ height: rect.height, left: 0, top: rect.top, width: rect.left }, rect.left);
    around(
      {
        height: rect.height,
        left: rect.right,
        top: rect.top,
        width: window.innerWidth - rect.right,
      },
      window.innerWidth - rect.right,
    );
    result.annotations.push({
      height: 0,
      label: `${Math.round(rect.width)}px wide`,
      left: rect.left,
      orientation: "h",
      top: rect.top + 12,
      width: rect.width,
    });
  }

  return result;
};

const currentBreakpoint = (width: number) =>
  breakpoints.find((breakpoint) => width >= breakpoint.min)?.name ?? "base";

export default function DevLayout() {
  const [active, setActive] = useState(false);
  const [showGrid, setShowGrid] = useState(false);
  const [data, setData] = useState<Scan | null>(null);
  const [viewport, setViewport] = useState({ height: 0, width: 0 });
  const frame = useRef(0);

  useEffect(() => {
    if (!active) {
      setData(null);
      return;
    }

    const update = () => {
      window.cancelAnimationFrame(frame.current);
      frame.current = window.requestAnimationFrame(() => {
        setData(scan());
        setViewport({ height: window.innerHeight, width: window.innerWidth });
      });
    };

    update();
    // Ignore the overlay's own renders, otherwise it would re-trigger itself forever.
    const observer = new MutationObserver((mutations) => {
      const external = mutations.some(
        (mutation) => !(mutation.target as Element).closest?.(".dev-layout, .dt-dock"),
      );
      if (external) update();
    });
    observer.observe(document.body, { attributes: true, childList: true, subtree: true });
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setActive(false);
    };
    document.addEventListener("keydown", onKey);
    return () => {
      window.cancelAnimationFrame(frame.current);
      observer.disconnect();
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, true);
      document.removeEventListener("keydown", onKey);
    };
  }, [active]);

  const layoutGrid = gridFor(viewport.width || window.innerWidth);

  return (
    <div className="dt-slot dev-layout">
      <button
        aria-pressed={active}
        className={`dt-pill${active ? " dt-pill--on" : ""}`}
        onClick={() => setActive((current) => !current)}
        type="button"
      >
        <Ruler size={16} />
        {active ? "Hide layout" : "Layout"}
      </button>

      {active && (
        <Theme theme="g10" className="dev-layout-legend dt-card">
          <span className="dev-layout-legend-title">
            {viewport.width} × {viewport.height} · {currentBreakpoint(viewport.width)}
          </span>
          <span className="dev-layout-legend-row">
            <i className="dev-layout-swatch dev-layout-swatch--padding" /> Padding
          </span>
          <span className="dev-layout-legend-row">
            <i className="dev-layout-swatch dev-layout-swatch--gap" /> Gap
          </span>
          <Toggle
            id="dev-layout-grid"
            labelA="Off"
            labelB="On"
            labelText="Grid"
            onToggle={setShowGrid}
            size="sm"
            toggled={showGrid}
          />
          {showGrid && (
            <span className="dev-layout-legend-note">
              {layoutGrid.count} columns · {Math.round(layoutGrid.width * 10) / 10}px wide ·{" "}
              {grid.gutter}px gutter · {grid.margin}px margin
            </span>
          )}
          <span className="dev-layout-legend-note">
            Numbers are $spacing tokens (05 = 16px, 07 = 32px). Esc to exit.
          </span>
        </Theme>
      )}

      {active &&
        data &&
        createPortal(
          <div className="dev-layout dev-layout-overlay">
            {showGrid &&
              Array.from({ length: layoutGrid.count }, (_, index) => (
                <div
                  aria-hidden="true"
                  className="dev-layout-grid-column"
                  key={`column-${index}`}
                  style={{
                    left: layoutGrid.start + index * (layoutGrid.width + grid.gutter),
                    width: layoutGrid.width,
                  }}
                />
              ))}

            {data.strips.map((strip, index) => (
              <div
                className={`dev-layout-strip dev-layout-strip--${strip.kind}`}
                key={`strip-${index}`}
                style={{
                  height: strip.height,
                  left: strip.left,
                  top: strip.top,
                  width: strip.width,
                }}
              >
                {strip.height >= 12 && strip.width >= 12 && <span>{strip.label}</span>}
              </div>
            ))}

            {data.regions.map((region, index) => (
              <div
                className="dev-layout-region"
                key={`region-${index}`}
                style={{
                  height: region.height,
                  left: region.left,
                  top: region.top,
                  width: region.width,
                }}
              >
                <span className="dev-layout-region-tag">{region.label}</span>
              </div>
            ))}

            {data.annotations.map((annotation, index) => (
              <div
                className={`dev-layout-annotation dev-layout-annotation--${annotation.orientation}`}
                key={`annotation-${index}`}
                style={{
                  height: annotation.orientation === "v" ? annotation.height : undefined,
                  left: annotation.left,
                  top: annotation.top,
                  width: annotation.orientation === "h" ? annotation.width : undefined,
                }}
              >
                <span>{annotation.label}</span>
              </div>
            ))}
          </div>,
          document.body,
        )}
    </div>
  );
}
