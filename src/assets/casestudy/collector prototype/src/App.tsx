import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  Breadcrumb,
  BreadcrumbItem,
  Button,
  Content,
  DataTable,
  Dropdown,
  Header,
  HeaderGlobalAction,
  HeaderGlobalBar,
  HeaderMenu,
  HeaderMenuItem,
  HeaderName,
  HeaderNavigation,
  Heading,
  IconButton,
  InlineLoading,
  InlineNotification,
  Layer,
  Link,
  Modal,
  MultiSelect,
  OverflowMenu,
  OverflowMenuItem,
  Pagination,
  RadioButton,
  RadioButtonGroup,
  SkipToContent,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeader,
  TableRow,
  TableToolbar,
  TableToolbarContent,
  TableToolbarSearch,
  TextArea,
  TextInput,
  Theme,
  ToastNotification,
  Tooltip,
} from "@carbon/react";
import {
  Add,
  AiLaunch,
  Apps,
  ArrowUpRight,
  ChatBot,
  CheckmarkFilled,
  CircleDash,
  Close,
  Delete,
  ErrorFilled,
  Filter,
  Help,
  Information,
  Notification,
  Renew,
  ShoppingCart,
} from "@carbon/icons-react";
import "./App.scss";
import DeployCollectorTearsheet from "./DeployCollectorTearsheet";
import DevInspector from "./DevInspector";
import DevLayout from "./DevLayout";
import DevNotes, { type DevTrigger } from "./DevNotes";
import SideRail from "./SideRail";

// The create flow is fixed to the tearsheet with a vertical step rail. The other variants
// (horizontal progress bar, modal then tearsheet) remain supported by the code below.
type CreateFlow = "rail" | "horizontal" | "split-modal";
type PageState = "collectors" | "many" | "empty";

type DeploymentCollector = {
  description: string;
  id: string;
  name: string;
};

type Collector = {
  id: string;
  name: string;
  description: string;
  health: "Online" | "Offline" | "Waiting";
  lastSeen: string;
  devices: string;
  version: string;
  versionDetail: string;
  deployed: string;
};

function CollectorPictogram() {
  return (
    <svg aria-hidden="true" className="empty-state-pictogram" viewBox="0 0 80 80">
      <ellipse
        cx="40"
        cy="68"
        opacity="0.5"
        rx="22"
        ry="7"
        style={{ fill: "var(--cds-background)" }}
      />
      <path d="M40 12 66 26 40 40 14 26Z" style={{ fill: "var(--cds-border-strong-01)" }} />
      <path d="M14 26 40 40V70L14 56Z" style={{ fill: "var(--cds-layer-02)" }} />
      <path d="M66 26 40 40V70L66 56Z" style={{ fill: "var(--cds-background)" }} />
      <path
        d="M22 30 30 34"
        strokeLinecap="round"
        strokeWidth="1.5"
        style={{ stroke: "var(--cds-border-strong-03)" }}
      />
    </svg>
  );
}

function DescriptionCell({ description }: { description: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isTruncated, setIsTruncated] = useState(false);

  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const checkTruncation = () => {
      const textEl = container.querySelector<HTMLElement>(".description-text");
      if (textEl) {
        setIsTruncated(textEl.scrollWidth > textEl.clientWidth);
      }
    };

    checkTruncation();
    const observer = new ResizeObserver(checkTruncation);
    observer.observe(container);
    return () => observer.disconnect();
  }, [description]);

  if (!description) {
    return <span>–</span>;
  }

  return (
    <div className="description-cell" ref={containerRef}>
      {isTruncated ? (
        <Tooltip
          align="top"
          autoAlign
          className="description-tooltip"
          enterDelayMs={100}
          label={description}
        >
          <button type="button" className="description-text">
            {description}
          </button>
        </Tooltip>
      ) : (
        <span className="description-text">{description}</span>
      )}
    </div>
  );
}

const headers = [
  { key: "name", header: "Name" },
  { key: "description", header: "Description" },
  { key: "health", header: "Health status" },
  { key: "lastSeen", header: "Last seen" },
  { key: "devices", header: "Number of devices" },
  { key: "version", header: "Version status" },
  { key: "deployed", header: "Deployed on" },
  { key: "action", header: "Action" },
];

const initialCollectors: Collector[] = [
  {
    id: "emea-flow",
    name: "EMEA-Flow",
    description: "EMEA flow collector",
    health: "Online",
    lastSeen: "5 min ago",
    devices: "124",
    version: "Up to date",
    versionDetail: "83b73bs",
    deployed: "09/03/26",
  },
  {
    id: "dublin-lan",
    name: "Dublin-LAN",
    description: "Dublin office LAN collector – monitors Dublin office traffic",
    health: "Online",
    lastSeen: "5 min ago",
    devices: "5000",
    version: "Up to date",
    versionDetail: "83b73bs",
    deployed: "09/03/26",
  },
  {
    id: "dc-west",
    name: "DC-West",
    description:
      "Primary western data center collector monitoring core infrastructure and network traffic across the western data center",
    health: "Offline",
    lastSeen: "2 hours ago",
    devices: "200",
    version: "Upgrade available",
    versionDetail: "Upgrade from 6sdn73bd to 82dus68",
    deployed: "09/03/26",
  },
];

const regions = ["EMEA", "APAC", "NA", "LATAM", "Dublin", "London", "Tokyo", "Sydney", "Berlin"];
const networks = ["Flow", "LAN", "WAN", "Edge", "Core", "Branch"];

const manyCollectors: Collector[] = Array.from({ length: 64 }, (_, index) => {
  const name = `${regions[index % regions.length]}-${networks[index % networks.length]}-${String(index + 1).padStart(2, "0")}`;
  const health: Collector["health"] =
    index === 5 ? "Waiting" : index % 7 === 3 ? "Offline" : "Online";
  const upgrade = index % 5 === 2;
  return {
    id: `many-${index}`,
    name,
    description:
      index % 4 === 0
        ? `${name} collector monitoring ${regions[index % regions.length]} network traffic and regional edge devices`
        : `${name} collector`,
    health,
    lastSeen: {
      Online: "5 min ago",
      Offline: "2 hours ago",
      Waiting: "Waiting for heartbeat",
    }[health],
    devices: String(((index * 137) % 4900) + 1),
    version: upgrade ? "Upgrade available" : "Up to date",
    versionDetail: upgrade ? "Upgrade from 6sdn73bd to 82dus68" : "83b73bs",
    deployed: "09/03/26",
  };
});

const healthFilterOptions: Collector["health"][] = ["Online", "Offline", "Waiting"];
const versionFilterOptions = ["Up to date", "Upgrade available"];
const devicesFilterOptions = [
  { value: "all", label: "All collectors" },
  { value: "with", label: "With devices" },
  { value: "without", label: "Without devices" },
];
const pageSizes = [10, 20, 50];

export default function App() {
  const [theme, setTheme] = useState<"g100" | "g10">("g100");
  const [collectors, setCollectors] = useState(initialCollectors);
  const [viewState, setViewState] = useState<"collectors" | "many">("collectors");
  const [filterEnabled, setFilterEnabled] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const filterFlyoutRef = useRef<HTMLDivElement>(null);
  const filterButtonRef = useRef<HTMLDivElement>(null);
  const [healthFilter, setHealthFilter] = useState<string[]>([]);
  const [versionFilter, setVersionFilter] = useState<string[]>([]);
  const [devicesFilter, setDevicesFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [query, setQuery] = useState("");
  const [createFlow] = useState<CreateFlow>("rail");
  const [createCollectorId, setCreateCollectorId] = useState<string | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [collectorName, setCollectorName] = useState("");
  const [collectorDescription, setCollectorDescription] = useState("");
  const [deploymentFromCreate, setDeploymentFromCreate] = useState(false);
  const [deploymentCollector, setDeploymentCollector] = useState<DeploymentCollector | null>(null);
  const [deleteCollector, setDeleteCollector] = useState<Collector | null>(null);
  const [moveSource, setMoveSource] = useState<Collector | null>(null);
  const [moveTarget, setMoveTarget] = useState<Collector | null>(null);
  const [rotateConfirmCollector, setRotateConfirmCollector] = useState<DeploymentCollector | null>(
    null,
  );
  const [rotateCollector, setRotateCollector] = useState<DeploymentCollector | null>(null);
  const [upgradeCollector, setUpgradeCollector] = useState<DeploymentCollector | null>(null);
  const [toast, setToast] = useState<{ id: number; message: string } | null>(null);

  const filteredCollectors = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return collectors.filter(
      (collector) =>
        (healthFilter.length === 0 || healthFilter.includes(collector.health)) &&
        (versionFilter.length === 0 || versionFilter.includes(collector.version)) &&
        (devicesFilter === "all" || (devicesFilter === "with") === (collector.devices !== "0")) &&
        (!normalizedQuery ||
          Object.values(collector).some((value) => value.toLowerCase().includes(normalizedQuery))),
    );
  }, [collectors, query, healthFilter, versionFilter, devicesFilter]);

  const lastPage = Math.max(1, Math.ceil(filteredCollectors.length / pageSize));
  const currentPage = Math.min(page, lastPage);
  const showPagination = collectors.length > pageSizes[0];
  const pagedCollectors = showPagination
    ? filteredCollectors.slice((currentPage - 1) * pageSize, currentPage * pageSize)
    : filteredCollectors;
  const hasActiveFilters =
    healthFilter.length > 0 || versionFilter.length > 0 || devicesFilter !== "all";

  useEffect(() => {
    if (!filterOpen) return;
    const onPointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (filterFlyoutRef.current?.contains(target) || filterButtonRef.current?.contains(target)) {
        return;
      }
      setFilterOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setFilterOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [filterOpen]);

  const changeFilter = (apply: () => void) => {
    setPage(1);
    apply();
  };

  const filterButton = (
    <div className="filter-button-wrap" ref={filterButtonRef}>
      <Button
        aria-expanded={filterOpen}
        className="filter-tab"
        kind="ghost"
        onClick={() => setFilterOpen((open) => !open)}
        renderIcon={Filter}
        size="md"
      >
        Filter
      </Button>
    </div>
  );

  const rows = pagedCollectors.map((collector) => ({
    ...collector,
    action: collector.id,
  }));

  const saveNewCollector = (id: string, name: string, description: string) =>
    setCollectors((current) => {
      if (current.some((collector) => collector.id === id)) {
        return current.map((collector) =>
          collector.id === id
            ? {
                ...collector,
                name,
                description: description || "Network collector",
              }
            : collector,
        );
      }
      return [
        {
          id,
          name,
          description: description || "Network collector",
          health: "Waiting",
          lastSeen: "Waiting for heartbeat",
          devices: "0",
          version: "Up to date",
          versionDetail: "83b73bs",
          deployed: "09/03/26",
        },
        ...current,
      ];
    });

  const isEmpty = collectors.length === 0;

  const changePageState = (value: PageState) => {
    setQuery("");
    setHealthFilter([]);
    setVersionFilter([]);
    setDevicesFilter("all");
    setPage(1);
    if (value === "empty") {
      setCollectors([]);
      return;
    }
    setViewState(value);
    setCollectors(value === "many" ? manyCollectors : initialCollectors);
    setFilterEnabled(value === "many");
    setFilterOpen(false);
  };

  const isTearsheetFlow = createFlow === "rail" || createFlow === "horizontal";

  const openCreate = () => {
    if (isTearsheetFlow) {
      setCreateCollectorId(`collector-${Date.now()}`);
      return;
    }
    setCollectorName("");
    setCollectorDescription("");
    setIsCreateModalOpen(true);
  };

  const descWordCount = collectorDescription.trim()
    ? collectorDescription.trim().split(/\s+/).length
    : 0;
  const isDescValid = descWordCount <= 100;

  const submitCreateModal = (proceed: boolean) => {
    if (!isDescValid) return;
    const name = collectorName.trim();
    if (!name) return;
    const description = collectorDescription.trim();
    const id = `collector-${Date.now()}`;
    saveNewCollector(id, name, description);
    setIsCreateModalOpen(false);
    if (proceed) {
      setDeploymentFromCreate(true);
      setDeploymentCollector({ id, name, description });
    } else {
      setToast({ id: Date.now(), message: `[${name}] created successfully` });
    }
  };

  const openEditModal = (collector: Collector) => {
    setEditingId(collector.id);
    setCollectorName(collector.name);
    setCollectorDescription(collector.description);
    setIsEditOpen(true);
  };

  const submitEditCollector = () => {
    if (!isDescValid) return;
    const name = collectorName.trim();
    if (!name || !editingId) return;
    const description = collectorDescription.trim();
    setCollectors((current) =>
      current.map((collector) =>
        collector.id === editingId
          ? {
              ...collector,
              name,
              description,
            }
          : collector,
      ),
    );
    setToast({ id: Date.now(), message: `[${name}] updated successfully` });
    setIsEditOpen(false);
  };

  const waitForHeartbeat = (collectorId: string) =>
    new Promise<void>((resolve) => {
      setCollectors((current) =>
        current.map((collector) =>
          collector.id === collectorId
            ? { ...collector, health: "Waiting", lastSeen: "Waiting for heartbeat" }
            : collector,
        ),
      );
      window.setTimeout(() => {
        setCollectors((current) =>
          current.map((collector) =>
            collector.id === collectorId
              ? { ...collector, health: "Online", lastSeen: "Just now" }
              : collector,
          ),
        );
        resolve();
      }, 2500);
    });

  const refreshCollectors = () => {
    setQuery("");
    const loading = collectors.filter((collector) => collector.health === "Waiting");
    if (loading.length === 0) return;
    setCollectors((current) =>
      current.map((collector) =>
        collector.health === "Waiting"
          ? { ...collector, health: "Online", lastSeen: "Just now" }
          : collector,
      ),
    );
    setToast({
      id: Date.now(),
      message:
        loading.length === 1
          ? `[${loading[0].name}] is going online`
          : "Collectors are going online",
    });
  };

  const removeCollector = (id: string) => {
    setCollectors((current) => current.filter((collector) => collector.id !== id));
  };

  const firstCollector = collectors[0];
  const firstWithDevices = collectors.find((collector) => collector.devices !== "0");
  const firstUpgradable = collectors.find((collector) => collector.version === "Upgrade available");

  const runDevTrigger = (trigger: DevTrigger) => {
    const asDeployment = (collector: Collector): DeploymentCollector => ({
      id: collector.id,
      name: collector.name,
      description: collector.description,
    });
    switch (trigger) {
      case "theme-g10":
        setTheme("g10");
        setToast({ id: Date.now(), message: "Switched to Light theme (Grey 10)" });
        break;
      case "theme-g100":
        setTheme("g100");
        setToast({ id: Date.now(), message: "Switched to Dark theme (Grey 100)" });
        break;
      case "empty":
      case "collectors":
      case "many":
        changePageState(trigger);
        break;
      case "noResults":
        if (isEmpty) changePageState("collectors");
        setPage(1);
        setQuery("no matching collector");
        break;
      case "create":
        openCreate();
        break;
      case "edit":
        if (firstCollector) openEditModal(firstCollector);
        break;
      case "rotate":
        if (firstCollector) setRotateConfirmCollector(asDeployment(firstCollector));
        break;
      case "delete":
        if (firstCollector) setDeleteCollector(firstCollector);
        break;
      case "move":
        if (firstWithDevices) {
          setMoveTarget(null);
          setMoveSource(firstWithDevices);
        }
        break;
      case "upgrade":
        if (firstUpgradable) setUpgradeCollector(asDeployment(firstUpgradable));
        break;
    }
  };

  return (
    <div className="concert-app">
      <Theme theme="g100">
        <Header aria-label="IBM Concert">
          <SkipToContent href="#main-content" />
          <HeaderName href="#" prefix="IBM">
            Concert
          </HeaderName>
          <HeaderNavigation aria-label="Primary navigation">
            <HeaderMenuItem href="#">Home</HeaderMenuItem>
            <HeaderMenuItem href="#">Resilience</HeaderMenuItem>
            <HeaderMenu aria-label="Observe" menuLinkName="Observe">
              <HeaderMenuItem href="#">Network collectors</HeaderMenuItem>
              <HeaderMenuItem href="#">Observability</HeaderMenuItem>
            </HeaderMenu>
            <HeaderMenuItem href="#">Optimize</HeaderMenuItem>
            <HeaderMenuItem href="#">Protect</HeaderMenuItem>
            <HeaderMenuItem href="#">Workflows</HeaderMenuItem>
            <HeaderMenuItem href="#">Data Apps</HeaderMenuItem>
            <HeaderMenu aria-label="Administration" menuLinkName="Administration">
              <HeaderMenuItem href="#">Settings</HeaderMenuItem>
              <HeaderMenuItem href="#">Access management</HeaderMenuItem>
            </HeaderMenu>
          </HeaderNavigation>
          <HeaderGlobalBar>
            <HeaderGlobalAction aria-label="Default instance">
              <span className="instance-label">Default</span>
            </HeaderGlobalAction>
            <HeaderGlobalAction aria-label="Language and AI">
              <AiLaunch size={20} />
            </HeaderGlobalAction>
            <HeaderGlobalAction aria-label="Help">
              <Help size={20} />
            </HeaderGlobalAction>
            <HeaderGlobalAction aria-label="Notifications">
              <Notification size={20} />
            </HeaderGlobalAction>
            <HeaderGlobalAction aria-label="User profile">
              <span className="avatar">JD</span>
            </HeaderGlobalAction>
            <HeaderGlobalAction aria-label="App switcher">
              <Apps size={20} />
            </HeaderGlobalAction>
          </HeaderGlobalBar>
        </Header>

        <SideRail />
      </Theme>

      <Theme theme={theme} className={`concert-theme concert-theme--${theme}`}>
        <Content id="main-content" className="dashboard">
        <section className="page-header" aria-labelledby="page-title">
          <div className="breadcrumb-bar">
            <Breadcrumb noTrailingSlash>
              <BreadcrumbItem href="#">Home</BreadcrumbItem>
              <BreadcrumbItem href="#">Observe</BreadcrumbItem>
              <BreadcrumbItem isCurrentPage>Network collectors</BreadcrumbItem>
            </Breadcrumb>
            <Stack orientation="horizontal" gap={1} className="breadcrumb-actions">
              <IconButton kind="ghost" label="Refresh page" size="md">
                <Renew />
              </IconButton>
              <IconButton kind="ghost" label="Open shopping cart" size="md">
                <ShoppingCart />
              </IconButton>
              <IconButton kind="ghost" label="Open assistant" size="md">
                <ChatBot />
              </IconButton>
            </Stack>
          </div>
          <div className="title-bar">
            <Heading id="page-title" className="page-title">
              Network collectors
            </Heading>
            <div className="title-actions">
              <Button href="#device-manager" kind="ghost" renderIcon={ArrowUpRight} size="md">
                Go to Device Manager
              </Button>
              <Button kind="primary" onClick={openCreate} renderIcon={Add} size="md">
                Create collector
              </Button>
            </div>
          </div>
        </section>

        {isEmpty ? (
          <section className="empty-collectors" aria-label="No collectors added">
            <CollectorPictogram />
            <h2 className="empty-collectors-title">No collectors added</h2>
            <p className="empty-collectors-description">
              Securely deploy a collector to your network.
            </p>
            <Button kind="primary" onClick={openCreate} size="md">
              Create collector
            </Button>
          </section>
        ) : (
          <section className="table-region" aria-label="Network collectors table">
            <div className="table-main">
              {filterEnabled && filterOpen && (
                <aside aria-label="Filters" className="filter-flyout" ref={filterFlyoutRef}>
                  <Heading className="filter-flyout-title">Filter</Heading>
                  <Layer>
                    <div className="filter-flyout-body">
                      <MultiSelect
                        id="filter-health"
                        items={healthFilterOptions}
                        itemToString={(item) => item ?? ""}
                        label="Choose options"
                        onChange={({ selectedItems }) =>
                          changeFilter(() => setHealthFilter(selectedItems ?? []))
                        }
                        selectedItems={healthFilter}
                        size="md"
                        titleText="Health status"
                      />
                      <MultiSelect
                        id="filter-version"
                        items={versionFilterOptions}
                        itemToString={(item) => item ?? ""}
                        label="Choose options"
                        onChange={({ selectedItems }) =>
                          changeFilter(() => setVersionFilter(selectedItems ?? []))
                        }
                        selectedItems={versionFilter}
                        size="md"
                        titleText="Version status"
                      />
                      <RadioButtonGroup
                        legendText="Devices"
                        name="filter-devices"
                        onChange={(value) => changeFilter(() => setDevicesFilter(String(value)))}
                        orientation="vertical"
                        valueSelected={devicesFilter}
                      >
                        {devicesFilterOptions.map(({ label, value }) => (
                          <RadioButton
                            id={`filter-devices-${value}`}
                            key={value}
                            labelText={label}
                            value={value}
                          />
                        ))}
                      </RadioButtonGroup>
                      {hasActiveFilters && (
                        <Button
                          className="filter-flyout-reset"
                          kind="ghost"
                          onClick={() =>
                            changeFilter(() => {
                              setHealthFilter([]);
                              setVersionFilter([]);
                              setDevicesFilter("all");
                            })
                          }
                          size="sm"
                        >
                          Reset filters
                        </Button>
                      )}
                    </div>
                  </Layer>
                </aside>
              )}
              <DataTable rows={rows} headers={headers} size="sm">
                {({
                  rows: tableRows,
                  headers: tableHeaders,
                  getHeaderProps,
                  getRowProps,
                  getTableProps,
                  getToolbarProps,
                }) => (
                  <TableContainer>
                    <TableToolbar {...getToolbarProps()}>
                      <TableToolbarContent>
                        {filterEnabled && filterButton}
                        <TableToolbarSearch
                          expanded
                          onChange={(_, value) => {
                            setPage(1);
                            setQuery(value ?? "");
                          }}
                          persistent
                          placeholder="Search collectors"
                          value={query}
                        />
                        <IconButton
                          className="table-refresh"
                          kind="ghost"
                          label="Refresh collectors"
                          onClick={refreshCollectors}
                          size="md"
                        >
                          <Renew />
                        </IconButton>
                      </TableToolbarContent>
                    </TableToolbar>
                    <div className="table-scroll">
                      <Table {...getTableProps()} aria-label="Network collectors">
                        <TableHead>
                          <TableRow>
                            {tableHeaders.map((header) => (
                              <TableHeader {...getHeaderProps({ header })} key={header.key}>
                                <span className="table-header-label">
                                  {header.header}
                                  {header.key === "devices" && (
                                    <Tooltip
                                      align="bottom"
                                      className="collector-tooltip"
                                      label="Click a number to view these devices in Device Manager. You can also assign devices to your collector there."
                                    >
                                      <Information
                                        className="tooltip-icon"
                                        size={16}
                                        tabIndex={0}
                                      />
                                    </Tooltip>
                                  )}
                                </span>
                              </TableHeader>
                            ))}
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {tableRows.map((row) => {
                            const source = pagedCollectors.find(
                              (collector) => collector.id === row.id,
                            );
                            if (!source) return null;
                            return (
                              <TableRow {...getRowProps({ row })} key={row.id}>
                                <TableCell>{source.name}</TableCell>
                                <TableCell>
                                  <DescriptionCell description={source.description} />
                                </TableCell>
                                <TableCell>
                                  {source.health === "Waiting" ? (
                                    <InlineLoading
                                      description="Waiting"
                                      iconDescription="Collector is waiting for heartbeat"
                                      status="active"
                                    />
                                  ) : (
                                    <span className="health">
                                      {source.health === "Online" ? (
                                        <CheckmarkFilled className="health-online" size={14} />
                                      ) : (
                                        <ErrorFilled className="health-offline" size={14} />
                                      )}
                                      {source.health}
                                    </span>
                                  )}
                                </TableCell>
                                <TableCell>{source.lastSeen}</TableCell>
                                <TableCell>
                                  {source.devices === "0" ? (
                                    source.devices
                                  ) : (
                                    <Link
                                      as="button"
                                      className="table-link"
                                      size="md"
                                      type="button"
                                    >
                                      {source.devices}
                                    </Link>
                                  )}
                                </TableCell>
                                <TableCell>
                                  <Stack className="version-cell" gap={1}>
                                    {source.version === "Upgrade available" ? (
                                      <Link
                                        as="button"
                                        className="table-link"
                                        onClick={() =>
                                          setUpgradeCollector({
                                            id: source.id,
                                            name: source.name,
                                            description: source.description,
                                          })
                                        }
                                        size="md"
                                        type="button"
                                      >
                                        {source.version}
                                      </Link>
                                    ) : (
                                      <span>{source.version}</span>
                                    )}
                                    <span className="version-detail">{source.versionDetail}</span>
                                  </Stack>
                                </TableCell>
                                <TableCell>{source.deployed}</TableCell>
                                <TableCell>
                                  <OverflowMenu
                                    aria-label={`Actions for ${source.name}`}
                                    flipped
                                    menuOptionsClass={`collector-overflow-menu collector-overflow-menu--${theme}`}
                                    size="sm"
                                  >
                                    <OverflowMenuItem
                                      itemText="Edit"
                                      onClick={() => openEditModal(source)}
                                    />
                                    <OverflowMenuItem
                                      hasDivider
                                      itemText="Rotate credentials"
                                      onClick={() =>
                                        setRotateConfirmCollector({
                                          id: source.id,
                                          name: source.name,
                                          description: source.description,
                                        })
                                      }
                                    />
                                    <OverflowMenuItem
                                      hasDivider
                                      disabled={source.devices === "0"}
                                      itemText="Move devices"
                                      onClick={() => {
                                        setMoveTarget(null);
                                        setMoveSource(source);
                                      }}
                                    />
                                    <OverflowMenuItem
                                      hasDivider
                                      isDelete
                                      itemText={
                                        <Stack
                                          className="collector-delete-item-content"
                                          orientation="horizontal"
                                        >
                                          <span>Delete</span>
                                          <Delete size={16} />
                                        </Stack>
                                      }
                                      onClick={() => setDeleteCollector(source)}
                                    />
                                  </OverflowMenu>
                                </TableCell>
                              </TableRow>
                            );
                          })}
                        </TableBody>
                      </Table>
                      {tableRows.length === 0 && (
                        <div className="empty-state">
                          {query
                            ? `No collectors match “${query}”`
                            : "No collectors match the filters"}
                        </div>
                      )}
                    </div>
                  </TableContainer>
                )}
              </DataTable>
              {showPagination && (
                <Pagination
                  backwardText="Previous page"
                  forwardText="Next page"
                  itemsPerPageText="Items per page:"
                  onChange={({ page: nextPage, pageSize: nextPageSize }) => {
                    setPage(nextPage);
                    setPageSize(nextPageSize);
                  }}
                  page={currentPage}
                  pageSize={pageSize}
                  pageSizes={pageSizes}
                  totalItems={filteredCollectors.length}
                />
              )}
            </div>
          </section>
        )}
      </Content>

      <Modal
        className="create-collector-modal"
        modalHeading="Create network collector"
        onRequestClose={() => setIsCreateModalOpen(false)}
        onRequestSubmit={() => submitCreateModal(true)}
        open={isCreateModalOpen}
        primaryButtonDisabled={!collectorName.trim() || !isDescValid}
        primaryButtonText={createFlow === "split-modal" ? "Save and proceed" : "Create"}
        secondaryButtonText="Cancel"
        size="sm"
      >
        <div className="create-collector-fields">
          <TextInput
            id="create-modal-collector-name"
            labelText="Name"
            onChange={(event) => setCollectorName(event.target.value)}
            placeholder="e.g. DC-West"
            size="md"
            value={collectorName}
          />
          <TextArea
            helperText={
              descWordCount > 0
                ? `${descWordCount}/100 words`
                : "100 words maximum. This helps identify your collector."
            }
            id="create-modal-collector-description"
            invalid={!isDescValid}
            invalidText={`Description cannot exceed 100 words (${descWordCount}/100 words).`}
            labelText="Description (Optional)"
            onChange={(event) => setCollectorDescription(event.target.value)}
            placeholder="e.g. Primary datacenter collector in DC"
            rows={3}
            value={collectorDescription}
          />
        </div>
      </Modal>

      <Modal
        className="create-collector-modal"
        modalHeading="Edit network collector"
        onRequestClose={() => setIsEditOpen(false)}
        onRequestSubmit={submitEditCollector}
        open={isEditOpen}
        primaryButtonDisabled={!isDescValid}
        primaryButtonText="Save"
        secondaryButtonText="Cancel"
        size="sm"
      >
        <div className="create-collector-fields">
          <TextInput
            helperText="Name cannot be changed after creation."
            id="edit-collector-name"
            labelText="Name"
            readOnly
            size="md"
            value={collectorName}
          />
          <TextArea
            helperText={
              descWordCount > 0
                ? `${descWordCount}/100 words`
                : "100 words maximum. This helps identify your collector."
            }
            id="edit-collector-description"
            invalid={!isDescValid}
            invalidText={`Description cannot exceed 100 words (${descWordCount}/100 words).`}
            labelText="Description (Optional)"
            onChange={(event) => setCollectorDescription(event.target.value)}
            placeholder="e.g. Primary datacenter collector in DC"
            rows={3}
            value={collectorDescription}
          />
        </div>
      </Modal>

      {createCollectorId && isTearsheetFlow && (
        <DeployCollectorTearsheet
          collectorDescription=""
          collectorId={createCollectorId}
          collectorName=""
          mode="create"
          stepper={createFlow === "horizontal" ? "horizontal" : "vertical"}
          theme={theme}
          onClose={() => setCreateCollectorId(null)}
          onDone={({ name }) => {
            setToast({ id: Date.now(), message: `[${name}] created successfully` });
          }}
          onSaved={({ name }) =>
            setToast({ id: Date.now(), message: `[${name}] created successfully` })
          }
          onSaveDetails={({ name, description }) =>
            saveNewCollector(createCollectorId, name, description)
          }
          onWaitForHeartbeat={waitForHeartbeat}
        />
      )}

      {deploymentCollector && (
        <DeployCollectorTearsheet
          collectorDescription={deploymentCollector.description}
          collectorId={deploymentCollector.id}
          collectorName={deploymentCollector.name}
          theme={theme}
          onClose={() => {
            setDeploymentCollector(null);
            setDeploymentFromCreate(false);
          }}
          onDone={() => {
            setToast({
              id: Date.now(),
              message: `[${deploymentCollector.name}] created successfully`,
            });
          }}
          onWaitForHeartbeat={waitForHeartbeat}
        />
      )}

      <Modal
        className="create-collector-modal"
        danger
        modalHeading="Rotate credentials"
        onRequestClose={() => setRotateConfirmCollector(null)}
        onRequestSubmit={() => {
          if (rotateConfirmCollector) {
            setCollectors((current) =>
              current.map((c) =>
                c.id === rotateConfirmCollector.id
                  ? { ...c, health: "Waiting", lastSeen: "Waiting for heartbeat" }
                  : c,
              ),
            );
            setRotateCollector(rotateConfirmCollector);
            setRotateConfirmCollector(null);
          }
        }}
        open={rotateConfirmCollector !== null}
        primaryButtonText="Rotate credentials"
        secondaryButtonText="Cancel"
        size="sm"
      >
        <Stack gap={5}>
          <span>
            After rotating the credentials, redeploy the network collector with the updated
            configuration to continue data collection.
          </span>
          <InlineNotification
            hideCloseButton
            kind="warning"
            lowContrast
            statusIconDescription="Warning"
            subtitle="When you rotate credentials, the old credentials are deleted and the existing deployment stops working. Redeploy right away to avoid interrupting metric collection across all your devices. The new credentials are shown only once."
            title="Rotate credentials"
          />
        </Stack>
      </Modal>

      <Modal
        danger
        modalHeading="Confirm delete"
        onRequestClose={() => setDeleteCollector(null)}
        onRequestSubmit={() => {
          if (!deleteCollector) return;
          removeCollector(deleteCollector.id);
          setToast({ id: Date.now(), message: `[${deleteCollector.name}] deleted successfully` });
          setDeleteCollector(null);
        }}
        open={deleteCollector !== null}
        primaryButtonText="Delete"
        secondaryButtonText="Cancel"
        size="sm"
      >
        <p>Do you want to delete this network collector?</p>
      </Modal>

      <Modal
        className="create-collector-modal move-devices-modal"
        modalHeading="Move devices to network collector"
        onRequestClose={() => setMoveSource(null)}
        onRequestSubmit={() => {
          if (!moveSource || !moveTarget) return;
          const moved = Number(moveSource.devices);
          setCollectors((current) =>
            current.map((collector) => {
              if (collector.id === moveSource.id) return { ...collector, devices: "0" };
              if (collector.id === moveTarget.id) {
                return { ...collector, devices: String(Number(collector.devices) + moved) };
              }
              return collector;
            }),
          );
          setToast({
            id: Date.now(),
            message: `${moved} devices moved from [${moveSource.name}] to [${moveTarget.name}]`,
          });
          setMoveSource(null);
        }}
        open={moveSource !== null}
        primaryButtonDisabled={!moveTarget}
        primaryButtonText="Confirm"
        secondaryButtonText="Cancel"
        size="sm"
      >
        <Stack gap={6}>
          <span>
            Select a network collector you want to move {moveSource?.devices ?? 0} devices to
          </span>
          <div className="move-devices-fields">
            <Dropdown
              id="move-devices-from"
              items={moveSource ? [moveSource] : []}
              itemToString={(item) => item?.name ?? ""}
              label=""
              readOnly
              selectedItem={moveSource}
              size="md"
              titleText="From"
            />
            <Dropdown
              id="move-devices-to"
              items={collectors.filter((collector) => collector.id !== moveSource?.id)}
              itemToString={(item) => item?.name ?? ""}
              label="Select a collector"
              onChange={({ selectedItem }) => setMoveTarget(selectedItem ?? null)}
              selectedItem={moveTarget}
              size="md"
              titleText="To"
            />
          </div>
        </Stack>
      </Modal>

      {rotateCollector && (
        <DeployCollectorTearsheet
          collectorDescription={rotateCollector.description}
          collectorId={rotateCollector.id}
          collectorName={rotateCollector.name}
          mode="rotate"
          theme={theme}
          onClose={() => {
            setRotateCollector(null);
            setToast({
              id: Date.now(),
              message: `[${rotateCollector.name}] credentials rotated successfully`,
            });
          }}
          onDone={() => {
            setRotateCollector(null);
            setToast({
              id: Date.now(),
              message: `[${rotateCollector.name}] credentials rotated successfully`,
            });
          }}
          onWaitForHeartbeat={waitForHeartbeat}
        />
      )}

      {upgradeCollector && (
        <DeployCollectorTearsheet
          collectorDescription={upgradeCollector.description}
          collectorId={upgradeCollector.id}
          collectorName={upgradeCollector.name}
          mode="upgrade"
          theme={theme}
          onClose={() => setUpgradeCollector(null)}
          onDone={() => {
            setCollectors((current) =>
              current.map((collector) =>
                collector.id === upgradeCollector.id
                  ? { ...collector, version: "Up to date", versionDetail: "82dus68" }
                  : collector,
              ),
            );
            setToast({
              id: Date.now(),
              message: `[${upgradeCollector.name}] upgraded successfully`,
            });
          }}
        />
      )}

      <div className="dt-dock" role="toolbar" aria-label="Dev tools">
        <DevLayout />
        <DevInspector />
        <DevNotes
          canTrigger={{
            collector: Boolean(firstCollector),
            upgrade: Boolean(firstUpgradable),
            withDevices: Boolean(firstWithDevices),
          }}
          currentTheme={theme}
          onThemeChange={setTheme}
          onTrigger={runDevTrigger}
        />
      </div>

      {toast && (
        <Theme theme="g10" className="toast-region">
          <ToastNotification
            key={toast.id}
            hideCloseButton={false}
            kind="success"
            onClose={() => {
              setToast(null);
              return false;
            }}
            role="status"
            subtitle={toast.message}
            timeout={8000}
            title="Success"
          />
        </Theme>
      )}
      </Theme>
    </div>
  );
}
