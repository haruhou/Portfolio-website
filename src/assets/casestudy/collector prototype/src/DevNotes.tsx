import { useState } from "react";
import {
  Accordion,
  AccordionItem,
  Button,
  Tab,
  TabList,
  TabPanel,
  TabPanels,
  Tabs,
  Theme,
} from "@carbon/react";
import { ChevronDown, Code } from "@carbon/icons-react";

export type DevTrigger =
  | "empty"
  | "collectors"
  | "many"
  | "noResults"
  | "create"
  | "edit"
  | "rotate"
  | "move"
  | "delete"
  | "upgrade"
  | "theme-g10"
  | "theme-g100";

type StateItem = {
  name: string;
  detail: string;
  trigger?: DevTrigger;
};

type StateGroup = { title: string; items: StateItem[] };

type Flow = {
  title: string;
  entry: string;
  steps: string[];
  rules?: string[];
  trigger?: DevTrigger;
};

const stateGroups: StateGroup[] = [
  {
    title: "Theme",
    items: [
      {
        name: "Light theme: Grey 10",
        detail:
          "Carbon g10 light theme for page content and overlays, with persistent dark global header and left nav.",
        trigger: "theme-g10",
      },
      {
        name: "Dark theme: Grey 100",
        detail: "Default IBM Concert dark theme using Carbon g100 tokens across all surfaces.",
        trigger: "theme-g100",
      },
    ],
  },
  {
    title: "Page",
    items: [
      {
        name: "Empty",
        detail: "Pictogram, “No collectors added” and a Create collector button. No table.",
        trigger: "empty",
      },
      {
        name: "Collectors added",
        detail: "Table without pagination (10 rows or fewer) and without the filter panel.",
        trigger: "collectors",
      },
      {
        name: "Many collectors",
        detail:
          "Pagination (10, 20 or 50 per page) and a filter flyout (health, version and devices) opened from the toolbar Filter button.",
        trigger: "many",
      },
      {
        name: "No results",
        detail: "Search or filters match nothing. The table body is replaced by a message.",
        trigger: "noResults",
      },
    ],
  },
  {
    title: "Table cells",
    items: [
      {
        name: "Health: Online / Offline",
        detail:
          "CheckmarkFilled (support-success) or ErrorFilled (support-error) with a text label.",
        trigger: "many",
      },
      {
        name: "Health: Waiting",
        detail:
          "InlineLoading. Used for new collectors and after rotating credentials. The Refresh button turns Waiting rows into Online.",
        trigger: "many",
      },
      {
        name: "Version: Up to date",
        detail: "Plain text with the build hash underneath (label-01).",
      },
      {
        name: "Version: Upgrade available",
        detail: "Link that opens the upgrade tearsheet. Shows “Upgrade from X to Y” underneath.",
        trigger: "upgrade",
      },
      {
        name: "Devices: 0 / more than 0",
        detail: "0 is plain text. More than 0 is a link. Move devices is disabled when 0.",
      },
      {
        name: "Description: truncated",
        detail: "Ellipsis, plus a tooltip with the full text only when the text is cut off.",
        trigger: "many",
      },
    ],
  },
  {
    title: "Forms and validation",
    items: [
      {
        name: "Name empty",
        detail: "Save and proceed is disabled until a name is entered.",
        trigger: "create",
      },
      {
        name: "Description over 100 words",
        detail:
          "TextArea invalid with “Description cannot exceed 100 words (n/100 words)”. Primary action is disabled.",
      },
      {
        name: "Command empty",
        detail: "Command field invalid, “This command is required”. Done is disabled.",
      },
      {
        name: "Name read-only",
        detail:
          "In Edit, the name is read-only with the helper “Name cannot be changed after creation.”",
        trigger: "edit",
      },
    ],
  },
  {
    title: "Overlays",
    items: [
      { name: "Edit modal", detail: "Small modal. Primary: Save.", trigger: "edit" },
      {
        name: "Rotate credentials confirm",
        detail: "Danger modal with a warning notification. Primary: Rotate credentials.",
        trigger: "rotate",
      },
      {
        name: "Move devices modal",
        detail: "From (read-only) and To dropdowns. Confirm is disabled until a target is chosen.",
        trigger: "move",
      },
      {
        name: "Delete confirm",
        detail: "Danger modal. Primary: Delete.",
        trigger: "delete",
      },
      {
        name: "Create / deploy tearsheet",
        detail: "Wide tearsheet. 88px from the top, max width 1232px, anchored to the bottom.",
        trigger: "create",
      },
    ],
  },
  {
    title: "Feedback",
    items: [
      { name: "Created", detail: "Success toast: “[name] created successfully”. Closes after 8s." },
      { name: "Updated", detail: "Success toast: “[name] updated successfully”." },
      { name: "Deleted", detail: "Success toast: “[name] deleted successfully”." },
      { name: "Moved", detail: "Success toast: “n devices moved from [A] to [B]”." },
      {
        name: "Rotated / upgraded",
        detail: "Success toast: “[name] credentials rotated / upgraded successfully”.",
      },
      { name: "Refresh", detail: "Success toast: “[name] is going online”." },
    ],
  },
];

const flows: Flow[] = [
  {
    title: "Create collector",
    entry: "Create collector button (header or empty state).",
    trigger: "create",
    steps: [
      "Step 1, Collector details: name (required) and description (optional, 100 words max).",
      "Save and proceed creates the row immediately: health Waiting, 0 devices, “Waiting for heartbeat”.",
      "Step 2, Deploy collector: warning notification, deployment tabs (Podman Run, Podman Play Kube, OpenShift) and a restart command. Every command is editable and has a copy button.",
      "Done closes the tearsheet and shows the “created successfully” toast.",
    ],
    rules: [
      "Step 2 has no Cancel, Back or close button. Credentials are shown only once, so Done is the only exit.",
      "Closing step 2 is treated the same as Done.",
      "Uses a tearsheet with a vertical step rail. Alternatives explored: horizontal progress bar, or a modal followed by the deploy tearsheet.",
    ],
  },
  {
    title: "Edit collector",
    entry: "Row overflow menu, Edit.",
    trigger: "edit",
    steps: [
      "Modal with a read-only name and an editable description.",
      "Save updates the row and shows a toast.",
    ],
    rules: [
      "Name cannot be changed after creation.",
      "Save is disabled when the description is over 100 words.",
    ],
  },
  {
    title: "Rotate credentials",
    entry: "Row overflow menu, Rotate credentials.",
    trigger: "rotate",
    steps: [
      "Danger modal explains the old credentials are deleted and the existing deployment stops working.",
      "Confirm sets the row to Waiting and opens the rotate tearsheet with new commands.",
      "Done (or close) shows the “credentials rotated successfully” toast.",
    ],
    rules: [
      "New credentials are shown only once.",
      "The tearsheet has no close button. Done is the only exit.",
    ],
  },
  {
    title: "Upgrade collector",
    entry: "“Upgrade available” link in the Version status column.",
    trigger: "upgrade",
    steps: [
      "Upgrade tearsheet with Podman Run, Podman Play Kube and OpenShift commands.",
      "Done (or close) marks the collector Up to date and shows a toast.",
    ],
  },
  {
    title: "Move devices",
    entry: "Row overflow menu, Move devices.",
    trigger: "move",
    steps: [
      "Modal: From (read-only) and To (all other collectors).",
      "Confirm moves all devices. The source drops to 0 and the target gains them. A toast confirms.",
    ],
    rules: [
      "The menu item is disabled when the collector has 0 devices.",
      "Confirm is disabled until a target is chosen.",
    ],
  },
  {
    title: "Delete collector",
    entry: "Row overflow menu, Delete.",
    trigger: "delete",
    steps: [
      "Danger modal: “Do you want to delete this network collector?”",
      "Delete removes the row and shows a toast.",
    ],
    rules: ["Deleting the last collector shows the empty state."],
  },
  {
    title: "Search, filter and refresh",
    entry: "Table toolbar and filter flyout.",
    steps: [
      "Search matches any column. Typing returns to page 1.",
      "Filter flyout (many-collectors state only): opens from the toolbar Filter button, floats over the table and closes on an outside click or Escape. Health, version and devices combine with AND. Reset filters appears once any filter is active.",
      "Refresh clears the search and turns Waiting rows into Online with a toast.",
    ],
  },
];

type DevNotesProps = {
  canTrigger: Record<"collector" | "withDevices" | "upgrade", boolean>;
  currentTheme?: "g100" | "g10";
  onThemeChange?: (theme: "g100" | "g10") => void;
  onTrigger: (trigger: DevTrigger) => void;
};

const needs: Partial<Record<DevTrigger, "collector" | "withDevices" | "upgrade">> = {
  edit: "collector",
  rotate: "collector",
  delete: "collector",
  move: "withDevices",
  upgrade: "upgrade",
};

export default function DevNotes({
  canTrigger,
  currentTheme = "g100",
  onThemeChange,
  onTrigger,
}: DevNotesProps) {
  const [expanded, setExpanded] = useState(false);

  const showButton = (trigger: DevTrigger | undefined, label: string) => {
    if (!trigger) return null;
    const requirement = needs[trigger];
    const isCurrentTheme =
      (trigger === "theme-g10" && currentTheme === "g10") ||
      (trigger === "theme-g100" && currentTheme === "g100");

    return (
      <Button
        disabled={requirement ? !canTrigger[requirement] : isCurrentTheme}
        kind={isCurrentTheme ? "ghost" : "tertiary"}
        onClick={() => {
          if (trigger === "theme-g10") {
            onThemeChange ? onThemeChange("g10") : onTrigger("theme-g10");
          } else if (trigger === "theme-g100") {
            onThemeChange ? onThemeChange("g100") : onTrigger("theme-g100");
          } else {
            onTrigger(trigger);
          }
        }}
        size="sm"
      >
        {isCurrentTheme ? "Active" : label}
      </Button>
    );
  };

  return (
    <div className="dt-slot">
      <button
        aria-expanded={expanded}
        className={`dt-pill${expanded ? " dt-pill--on" : ""}`}
        onClick={() => setExpanded((current) => !current)}
        type="button"
      >
        <Code size={16} />
        Dev notes
      </button>

      {expanded && (
        <Theme theme="g10" className="dev-notes dt-panel">
          <section aria-label="Dev notes">
            <div className="dev-notes-header dt-panel-header">
              <span className="dt-panel-title">Dev notes</span>
              <button
                aria-label="Collapse dev notes"
                className="dt-close"
                onClick={() => setExpanded(false)}
                type="button"
              >
                <ChevronDown size={16} />
              </button>
            </div>
            <div className="dev-notes-theme-bar">
              <span className="dev-notes-theme-label">Theme</span>
              <div className="dev-notes-theme-options">
                <button
                  aria-pressed={currentTheme === "g10"}
                  className={`dev-notes-theme-btn${currentTheme === "g10" ? " dev-notes-theme-btn--active" : ""}`}
                  onClick={() => {
                    if (onThemeChange) onThemeChange("g10");
                    else onTrigger("theme-g10");
                  }}
                  type="button"
                >
                  Light: Grey 10
                </button>
                <button
                  aria-pressed={currentTheme === "g100"}
                  className={`dev-notes-theme-btn${currentTheme === "g100" ? " dev-notes-theme-btn--active" : ""}`}
                  onClick={() => {
                    if (onThemeChange) onThemeChange("g100");
                    else onTrigger("theme-g100");
                  }}
                  type="button"
                >
                  Dark: Grey 100
                </button>
              </div>
            </div>

            <Tabs>
              <TabList aria-label="Dev notes sections" contained>
                <Tab>States</Tab>
                <Tab>Flows</Tab>
              </TabList>
              <TabPanels>
                <TabPanel>
                  <Accordion size="sm">
                    {stateGroups.map(({ items, title }) => (
                      <AccordionItem key={title} title={title}>
                        <ul className="dev-notes-list">
                          {items.map(({ detail, name, trigger }) => (
                            <li className="dev-notes-item" key={name}>
                              <span className="dev-notes-item-name">{name}</span>
                              <span className="dev-notes-item-detail">{detail}</span>
                              {showButton(trigger, "Show")}
                            </li>
                          ))}
                        </ul>
                      </AccordionItem>
                    ))}
                  </Accordion>
                </TabPanel>
                <TabPanel>
                  <Accordion size="sm">
                    {flows.map(({ entry, rules, steps, title, trigger }) => (
                      <AccordionItem key={title} title={title}>
                        <div className="dev-notes-flow">
                          <span className="dev-notes-item-detail">
                            <strong>Entry:</strong> {entry}
                          </span>
                          <ol className="dev-notes-steps">
                            {steps.map((step) => (
                              <li key={step}>{step}</li>
                            ))}
                          </ol>
                          {rules && (
                            <>
                              <span className="dev-notes-item-name">Rules</span>
                              <ul className="dev-notes-rules">
                                {rules.map((rule) => (
                                  <li key={rule}>{rule}</li>
                                ))}
                              </ul>
                            </>
                          )}
                          {showButton(trigger, "Open this flow")}
                        </div>
                      </AccordionItem>
                    ))}
                  </Accordion>
                </TabPanel>
              </TabPanels>
            </Tabs>
          </section>
        </Theme>
      )}
    </div>
  );
}
