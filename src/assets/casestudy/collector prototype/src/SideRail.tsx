import { useRef, useState } from "react";
import {
  Button,
  IconButton,
  Popover,
  PopoverContent,
  SideNav,
  SideNavDivider,
  SideNavItems,
} from "@carbon/react";
import {
  Add,
  BareMetalServer,
  ChartArea,
  ChartBar,
  CloudAlerting,
  Compass,
  Dashboard,
  Gears,
  Group,
  Network_3,
  SidePanelOpen,
} from "@carbon/icons-react";
import type { CarbonIconType } from "@carbon/icons-react";

type RailItemProps = {
  icon: CarbonIconType;
  label: string;
};

const mainItems: RailItemProps[] = [
  { label: "Dashboard", icon: Dashboard },
  { label: "Create", icon: Add },
  { label: "Inventory", icon: ChartBar },
  { label: "Servers", icon: BareMetalServer },
  { label: "Network", icon: Network_3 },
  { label: "Alerts", icon: CloudAlerting },
  { label: "Explore", icon: Compass },
  { label: "Analytics", icon: ChartArea },
];

const administrationItems = [
  "Settings",
  "Access management",
  "Integrations",
  "API keys",
  "Audit log",
  "Licenses",
];

function RailItem({ icon: Icon, label }: RailItemProps) {
  return (
    <div className="rail-item">
      <IconButton align="right" enterDelayMs={0} kind="ghost" label={label} size="sm">
        <Icon size={16} />
      </IconButton>
    </div>
  );
}

function AdministrationItem() {
  const [open, setOpen] = useState(false);
  const closeTimer = useRef<number | undefined>(undefined);

  const show = () => {
    window.clearTimeout(closeTimer.current);
    setOpen(true);
  };
  const hide = () => {
    window.clearTimeout(closeTimer.current);
    closeTimer.current = window.setTimeout(() => setOpen(false), 120);
  };

  return (
    <div
      className="rail-item rail-item--menu"
      onBlur={hide}
      onFocus={show}
      onMouseEnter={show}
      onMouseLeave={hide}
    >
      <Popover align="right-top" caret onRequestClose={() => setOpen(false)} open={open}>
        <IconButton
          align="right"
          aria-expanded={open}
          aria-haspopup="menu"
          kind="ghost"
          label="Administration"
          onClick={() => setOpen((current) => !current)}
          size="sm"
        >
          <Gears size={16} />
        </IconButton>
        <PopoverContent className="rail-menu">
          <span className="rail-menu-label">Administration</span>
          {administrationItems.map((item) => (
            <Button className="rail-menu-item" key={item} kind="ghost" size="sm">
              {item}
            </Button>
          ))}
        </PopoverContent>
      </Popover>
    </div>
  );
}

export default function SideRail() {
  return (
    <SideNav
      addFocusListeners={false}
      addMouseListeners={false}
      aria-label="Product navigation"
      className="concert-rail"
      expanded={false}
      isFixedNav
      isPersistent
      isRail
    >
      <SideNavItems>
        {mainItems.map((item) => (
          <RailItem key={item.label} {...item} />
        ))}
        <SideNavDivider />
        <AdministrationItem />
        <RailItem icon={Group} label="Teams" />
      </SideNavItems>
      <div className="rail-footer">
        <IconButton align="right" kind="ghost" label="Open side panel" size="md">
          <SidePanelOpen size={16} />
        </IconButton>
      </div>
    </SideNav>
  );
}
