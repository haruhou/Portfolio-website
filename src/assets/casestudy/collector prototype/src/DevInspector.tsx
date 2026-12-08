import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Theme } from "@carbon/react";
import { Cursor_1 } from "@carbon/icons-react";

const DOCS = "https://carbondesignsystem.com/components";

type Entry = {
  selector: string;
  name: string | ((el: Element) => string);
  docs?: string;
  custom?: boolean;
  note?: string;
};

// Order matters: the nearest ancestor that matches wins, and within one element the first entry
// wins. Carbon components are matched by their rendered class names, so portaled menus, modals
// and tooltips are inspectable too.
const registry: Entry[] = [
  // Custom parts of this prototype (not stock Carbon)
  {
    selector: ".tearsheet-shell",
    name: "Wide tearsheet",
    custom: true,
    note: "Hand-built. Anchored to the bottom, 88px from the top, centered, max width 1232px (size guide). Replace with the IBM Products CreateTearsheet.",
  },
  {
    selector: ".tearsheet-header",
    name: "Tearsheet header",
    custom: true,
    note: "Title (heading-04) and subtitle. The close button is hidden on the deploy step.",
  },
  {
    selector: ".tearsheet-rail",
    name: "Tearsheet step rail",
    custom: true,
    note: "Vertical ProgressIndicator, 16rem wide, full height of the body.",
  },
  {
    selector: ".tearsheet-footer",
    name: "Tearsheet footer",
    custom: true,
    note: "64px tall. Cancel on the left, full-height primary action on the right.",
  },
  {
    selector: ".editable-command-field",
    name: "Editable command field",
    custom: true,
    note: "TextArea in monospace + CopyButton (top right) + Show more/less toggle. Invalid when empty.",
  },
  {
    selector: ".filter-flyout",
    name: "Filter flyout",
    custom: true,
    note: "20rem flyout anchored under the toolbar Filter button. Closes on outside click or Escape. Many-collectors state only. Filters combine with AND.",
  },
  {
    selector: ".description-cell",
    name: "Truncated description",
    custom: true,
    note: "Single line with ellipsis. The tooltip only exists when the text is actually cut off.",
  },
  {
    selector: ".health",
    name: "Health status",
    custom: true,
    note: "Icon + text. Online: CheckmarkFilled (support-success). Offline: ErrorFilled (support-error). Waiting uses InlineLoading.",
  },
  {
    selector: ".empty-collectors",
    name: "Empty state",
    custom: true,
    note: "Pictogram, heading-03 title, body text and a primary button. Shown when there are no collectors.",
  },
  {
    selector: ".page-header",
    name: "Page header",
    custom: true,
    note: "Breadcrumb bar (48px) + title bar. Check against the Carbon / IBM Products PageHeader before building.",
  },
  {
    selector: ".rail-menu",
    name: "Administration menu",
    custom: true,
    note: "Popover opened on hover/focus of the rail item, with a label and ghost buttons.",
  },
  // Carbon components
  { selector: ".cds--copy-btn", name: "CopyButton", docs: "code-snippet" },
  {
    selector: ".cds--btn",
    name: (el) => (el.classList.contains("cds--btn--icon-only") ? "IconButton" : "Button"),
    docs: "button",
  },
  { selector: ".cds--link", name: "Link", docs: "link" },
  { selector: ".cds--inline-loading", name: "InlineLoading", docs: "loading" },
  { selector: ".cds--overflow-menu-options", name: "OverflowMenu (menu)", docs: "overflow-menu" },
  { selector: ".cds--overflow-menu", name: "OverflowMenu", docs: "overflow-menu" },
  { selector: ".cds--tooltip-content", name: "Tooltip", docs: "tooltip" },
  { selector: ".cds--popover-content", name: "Popover", docs: "popover" },
  { selector: ".cds--search", name: "Search (table toolbar)", docs: "search" },
  { selector: ".cds--table-toolbar", name: "TableToolbar", docs: "data-table" },
  { selector: ".cds--data-table", name: "DataTable", docs: "data-table" },
  { selector: ".cds--pagination", name: "Pagination", docs: "pagination" },
  { selector: ".cds--modal-container", name: "Modal", docs: "modal" },
  { selector: ".cds--inline-notification", name: "InlineNotification", docs: "notification" },
  { selector: ".cds--toast-notification", name: "ToastNotification", docs: "notification" },
  { selector: ".cds--text-input", name: "TextInput", docs: "text-input" },
  { selector: ".cds--text-area", name: "TextArea", docs: "text-area" },
  { selector: ".cds--multi-select", name: "MultiSelect", docs: "dropdown" },
  { selector: ".cds--dropdown", name: "Dropdown", docs: "dropdown" },
  { selector: ".cds--radio-button-group", name: "RadioButtonGroup", docs: "radio-button" },
  { selector: ".cds--tabs", name: "Tabs", docs: "tabs" },
  { selector: ".cds--progress", name: "ProgressIndicator", docs: "progress-indicator" },
  { selector: ".cds--accordion", name: "Accordion", docs: "accordion" },
  { selector: ".cds--breadcrumb", name: "Breadcrumb", docs: "breadcrumb" },
  { selector: ".cds--header__action", name: "HeaderGlobalAction", docs: "ui-shell-header" },
  { selector: ".cds--header", name: "UI Shell Header", docs: "ui-shell-header" },
  {
    selector: ".cds--side-nav",
    name: "SideNav (rail)",
    docs: "ui-shell-left-panel",
    note: "Carbon SideNav with isRail, restyled to 48px with a custom popover for Administration.",
  },
];

const spacingTokens: Record<number, string> = {
  2: "01",
  4: "02",
  8: "03",
  12: "04",
  16: "05",
  24: "06",
  32: "07",
  40: "08",
  48: "09",
  64: "10",
  80: "11",
  96: "12",
  160: "13",
};

const colorTokens = [
  "background",
  "background-hover",
  "background-inverse",
  "layer-01",
  "layer-02",
  "layer-03",
  "layer-hover-01",
  "layer-hover-02",
  "layer-selected-01",
  "field-01",
  "field-02",
  "border-subtle-01",
  "border-subtle-02",
  "border-strong-01",
  "border-interactive",
  "text-primary",
  "text-secondary",
  "text-helper",
  "text-placeholder",
  "text-on-color",
  "text-inverse",
  "text-error",
  "link-primary",
  "icon-primary",
  "icon-secondary",
  "icon-on-color",
  "interactive",
  "support-error",
  "support-success",
  "support-warning",
  "button-primary",
  "button-secondary",
  "button-danger-primary",
  "overlay",
];

const typeStyles: Record<string, string> = {
  "12/400/16": "label-01",
  "14/400/18": "body-compact-01",
  "14/400/20": "body-01",
  "16/400/22": "body-compact-02",
  "16/400/24": "body-02",
  "14/600/18": "heading-compact-01",
  "14/600/20": "heading-01",
  "16/600/22": "heading-compact-02",
  "16/600/24": "heading-02",
  "20/400/28": "heading-03",
  "28/400/36": "heading-04",
  "32/400/40": "heading-05",
};

const kinds = [
  "primary",
  "secondary",
  "tertiary",
  "ghost",
  "danger",
  "danger--primary",
  "danger--tertiary",
  "danger--ghost",
];

type Info = {
  background?: string;
  custom: boolean;
  docs?: string;
  gap?: string;
  name: string;
  note?: string;
  padding?: string;
  props: string[];
  rect: DOMRect;
  size: string;
  text?: string;
  textColor?: string;
};

export const px = (value: string) => Math.round(parseFloat(value) || 0);
export const spacing = (value: number) =>
  spacingTokens[value] ? `$spacing-${spacingTokens[value]}` : `${value}px`;

const edges = (style: CSSStyleDeclaration, prefix: "padding") => {
  const [t, r, b, l] = ["Top", "Right", "Bottom", "Left"].map((side) =>
    px(style.getPropertyValue(`${prefix}-${side.toLowerCase()}`)),
  );
  if (!t && !r && !b && !l) return undefined;
  if (t === b && l === r) return t === l ? spacing(t) : `${spacing(t)} ${spacing(l)}`;
  return [t, r, b, l].map(spacing).join(" ");
};

const isTransparent = (color: string) => color === "transparent" || /rgba\(.+,\s*0\)$/.test(color);

// Resolves a computed color back to the Carbon token it came from, in the element's own theme.
const tokenFor = (host: Element, color: string) => {
  if (!color || isTransparent(color)) return undefined;
  const probe = document.createElement("span");
  probe.style.display = "none";
  host.appendChild(probe);
  let match: string | undefined;
  for (const token of colorTokens) {
    probe.style.color = `var(--cds-${token})`;
    if (getComputedStyle(probe).color === color) {
      match = `$${token}`;
      break;
    }
  }
  probe.remove();
  return match ?? color;
};

const describe = (el: Element, entry: Entry): Info => {
  const style = getComputedStyle(el);
  const rect = el.getBoundingClientRect();
  const classes = [...el.classList];
  const field = el.matches("input, textarea") ? el : el.querySelector("input, textarea");
  const host = el.parentElement ?? el;

  const props: string[] = [];
  const size = classes
    .map((name) => name.match(/--(?:size-)?(xs|sm|md|lg|xl|2xl)$/)?.[1])
    .find(Boolean);
  if (size) props.push(`size="${size}"`);
  const kind = classes
    .map((name) => name.match(/^cds--btn--(.+)$/)?.[1])
    .find((value) => value && kinds.includes(value));
  if (kind) props.push(`kind="${kind}"`);
  if (el.closest(".cds--modal--danger")) props.push("danger");
  if (
    (el as HTMLButtonElement).disabled ||
    el.getAttribute("aria-disabled") === "true" ||
    classes.some((name) => name.endsWith("--disabled")) ||
    (field as HTMLInputElement | null)?.disabled
  ) {
    props.push("disabled");
  }
  if (
    el.hasAttribute("data-invalid") ||
    el.querySelector("[data-invalid]") ||
    classes.some((name) => name.endsWith("--invalid"))
  ) {
    props.push("invalid");
  }
  if (
    classes.some((name) => name.endsWith("--readonly")) ||
    (field as HTMLInputElement | null)?.readOnly
  ) {
    props.push("readOnly");
  }
  if (el.getAttribute("aria-expanded") === "true") props.push("expanded");

  const hasText = [...el.childNodes].some(
    (node) => node.nodeType === Node.TEXT_NODE && node.textContent?.trim(),
  );
  const showType = hasText || el.matches("input, textarea, button, a");
  const typeKey = `${px(style.fontSize)}/${style.fontWeight}/${px(style.lineHeight)}`;
  const mono = /mono/i.test(style.fontFamily);

  const gap = px(style.rowGap) || px(style.columnGap);
  const background = isTransparent(style.backgroundColor)
    ? undefined
    : tokenFor(host, style.backgroundColor);

  return {
    background,
    custom: Boolean(entry.custom),
    docs: entry.docs ? `${DOCS}/${entry.docs}/usage` : undefined,
    gap: gap && /flex|grid/.test(style.display) ? spacing(gap) : undefined,
    name: typeof entry.name === "function" ? entry.name(el) : entry.name,
    note: entry.note,
    padding: edges(style, "padding"),
    props,
    rect,
    size: `${Math.round(rect.width)} × ${Math.round(rect.height)} px`,
    text: showType
      ? `${typeStyles[typeKey] ?? `${typeKey.replace(/\//g, " / ")}`}${mono ? " (mono)" : ""}`
      : undefined,
    textColor: showType ? tokenFor(host, style.color) : undefined,
  };
};

const resolve = (target: Element | null): Info | null => {
  if (!target || target.closest(".dev-inspector, .dev-layout, .dev-notes, .dt-dock")) return null;
  for (let el: Element | null = target; el && el !== document.body; el = el.parentElement) {
    for (const entry of registry) {
      if (el.matches(entry.selector)) return describe(el, entry);
    }
  }
  return null;
};

export default function DevInspector() {
  const [active, setActive] = useState(false);
  const [pinned, setPinned] = useState(false);
  const [info, setInfo] = useState<Info | null>(null);
  const lastEl = useRef<Element | null>(null);
  const frame = useRef(0);
  const pinnedRef = useRef(false);

  useEffect(() => {
    pinnedRef.current = pinned;
  }, [pinned]);

  useEffect(() => {
    if (!active) {
      setInfo(null);
      setPinned(false);
      lastEl.current = null;
      return;
    }

    const onMove = (event: MouseEvent) => {
      if (pinnedRef.current) return;
      window.cancelAnimationFrame(frame.current);
      frame.current = window.requestAnimationFrame(() => {
        const target = event.target as Element | null;
        if (target === lastEl.current) return;
        lastEl.current = target;
        setInfo(resolve(target));
      });
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setActive(false);
      if (
        event.key.toLowerCase() === "p" &&
        !/input|textarea/i.test(document.activeElement?.tagName ?? "")
      ) {
        setPinned((current) => !current);
      }
    };
    const onScroll = () => {
      if (pinnedRef.current) return;
      lastEl.current = null;
      setInfo(null);
    };

    document.addEventListener("mousemove", onMove, true);
    document.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onScroll, true);
    return () => {
      window.cancelAnimationFrame(frame.current);
      document.removeEventListener("mousemove", onMove, true);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", onScroll, true);
    };
  }, [active]);

  const cardWidth = 320;
  const margin = 8;
  let cardStyle: React.CSSProperties | undefined;
  if (info) {
    const left = Math.min(Math.max(margin, info.rect.left), window.innerWidth - cardWidth - margin);
    const below = info.rect.bottom + margin;
    cardStyle =
      below + 260 < window.innerHeight
        ? { left, top: below }
        : { left, bottom: window.innerHeight - info.rect.top + margin };
  }

  return (
    <div className="dt-slot">
      <button
        aria-pressed={active}
        className={`dev-inspector dt-pill${active ? " dt-pill--on" : ""}`}
        onClick={() => setActive((current) => !current)}
        type="button"
      >
        <Cursor_1 size={16} />
        {active ? "Stop inspecting" : "Inspect"}
      </button>

      {active &&
        info &&
        createPortal(
          <>
            <div
              aria-hidden="true"
              className={`dev-inspector dev-inspector-box${info.custom ? " dev-inspector-box--custom" : ""}`}
              style={{
                height: info.rect.height,
                left: info.rect.left,
                top: info.rect.top,
                width: info.rect.width,
              }}
            />
            <Theme
              theme="g10"
              className={`dev-inspector dt-card dev-inspector-card${pinned ? " dev-inspector-card--pinned" : ""}`}
              style={cardStyle}
            >
              <div className="dev-inspector-card-header">
                <span className="dev-inspector-card-name">{info.name}</span>
                {info.custom && <span className="dev-inspector-badge">Custom</span>}
              </div>
              <dl className="dev-inspector-rows">
                {info.props.length > 0 && (
                  <>
                    <dt>Props</dt>
                    <dd>{info.props.join("  ")}</dd>
                  </>
                )}
                <dt>Size</dt>
                <dd>{info.size}</dd>
                {info.padding && (
                  <>
                    <dt>Padding</dt>
                    <dd>{info.padding}</dd>
                  </>
                )}
                {info.gap && (
                  <>
                    <dt>Gap</dt>
                    <dd>{info.gap}</dd>
                  </>
                )}
                {info.text && (
                  <>
                    <dt>Type</dt>
                    <dd>{info.text}</dd>
                  </>
                )}
                {info.textColor && (
                  <>
                    <dt>Text color</dt>
                    <dd>{info.textColor}</dd>
                  </>
                )}
                {info.background && (
                  <>
                    <dt>Background</dt>
                    <dd>{info.background}</dd>
                  </>
                )}
              </dl>
              {info.note && <p className="dev-inspector-note">{info.note}</p>}
              {info.docs && (
                <a className="dev-inspector-docs" href={info.docs} rel="noreferrer" target="_blank">
                  {info.docs.replace("https://", "")}
                </a>
              )}
              <p className="dev-inspector-hint">
                {pinned ? "Pinned. Press P to unpin" : "Press P to pin"} · Esc to exit
              </p>
            </Theme>
          </>,
          document.body,
        )}
    </div>
  );
}
