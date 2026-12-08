import { useRef, useState } from "react";
import {
  Button,
  CopyButton,
  Heading,
  IconButton,
  InlineNotification,
  ProgressIndicator,
  ProgressStep,
  Stack,
  Tab,
  TabList,
  TabPanel,
  TabPanels,
  Tabs,
  TextArea,
  TextInput,
  Theme,
} from "@carbon/react";
import { ChevronDown, ChevronUp, Close } from "@carbon/icons-react";

type CollectorDetails = { name: string; description: string };

type DeployCollectorTearsheetProps = {
  collectorDescription: string;
  collectorId: string;
  collectorName: string;
  onClose: () => void;
  mode?: "create" | "deploy" | "redeploy" | "rotate" | "upgrade";
  onDone: (details: CollectorDetails) => void;
  stepper?: "vertical" | "horizontal";
  onSaved?: (details: CollectorDetails) => void;
  onSaveDetails?: (details: CollectorDetails) => void;
  onWaitForHeartbeat?: (collectorId: string) => Promise<void>;
  theme?: "g100" | "g10";
};

type DeploymentCommand = {
  label: string;
  command: (collectorId: string, apiKey: string) => string;
};

const deploymentCommands: DeploymentCommand[] = [
  {
    label: "Podman Run",
    command: (collectorId) => `podman run -d \\
  --name ibm-concert-network-collector \\
  --restart=always \\
  -e COLLECTOR_ID=${collectorId} \\
  -e CONCERT_ENDPOINT=https://concert.example.com \\
  icr.io/concert/network-collector:latest`,
  },
  {
    label: "Podman Play Kube",
    command: (collectorId) => `cat <<'EOF' > concert-collector.yaml
apiVersion: v1
kind: Pod
metadata:
  name: ibm-concert-network-collector
spec:
  containers:
    - name: collector
      image: icr.io/concert/network-collector:latest
      env:
        - name: COLLECTOR_ID
          value: "${collectorId}"
EOF
podman play kube concert-collector.yaml`,
  },
  {
    label: "OpenShift",
    command: (collectorId) => `oc create deployment concert-network-collector \\
  --image=icr.io/concert/network-collector:latest
oc set env deployment/concert-network-collector \\
  COLLECTOR_ID=${collectorId} \\
  CONCERT_ENDPOINT=https://concert.example.com`,
  },
];

const upgradeCommands: DeploymentCommand[] = [
  {
    label: "Podman Run",
    command: (collectorId) => `podman pull icr.io/concert/network-collector:latest
podman stop ibm-concert-network-collector
podman rm ibm-concert-network-collector
podman run -d \\
  --name ibm-concert-network-collector \\
  --restart=always \\
  -e COLLECTOR_ID=${collectorId} \\
  -e CONCERT_ENDPOINT=https://concert.example.com \\
  icr.io/concert/network-collector:latest`,
  },
  {
    label: "Podman Play Kube",
    command: (collectorId) => `podman pull icr.io/concert/network-collector:latest
podman play kube --down concert-collector.yaml
sed -i 's|value: ".*"|value: "${collectorId}"|' concert-collector.yaml
podman play kube concert-collector.yaml`,
  },
  {
    label: "OpenShift",
    command: (collectorId) => `oc set image deployment/concert-network-collector \\
  collector=icr.io/concert/network-collector:latest
oc set env deployment/concert-network-collector \\
  COLLECTOR_ID=${collectorId}
oc rollout status deployment/concert-network-collector`,
  },
];

const rotateCommands: DeploymentCommand[] = [
  {
    label: "Podman Run",
    command: (collectorId, apiKey) => `podman stop ibm-concert-network-collector
podman rm ibm-concert-network-collector
podman run -d \\
  --name ibm-concert-network-collector \\
  --restart=always \\
  -e CLIENT_ID=${collectorId} \\
  -e CLIENT_SECRET=${apiKey} \\
  -e CONCERT_ENDPOINT=https://concert.example.com \\
  icr.io/concert/network-collector:latest`,
  },
  {
    label: "Podman Play Kube",
    command: (collectorId, apiKey) => `podman play kube --down concert-collector.yaml
sed -i 's|value: ".*"|value: "${apiKey}"|' concert-collector.yaml
# CLIENT_ID=${collectorId}
podman play kube concert-collector.yaml`,
  },
  {
    label: "OpenShift",
    command: (collectorId, apiKey) => `oc set env deployment/concert-network-collector \\
  CLIENT_ID=${collectorId} \\
  CLIENT_SECRET=${apiKey}
oc rollout restart deployment/concert-network-collector`,
  },
];

const restartCommand = `systemctl --user enable --now podman-restart.service
loginctl enable-linger $USER`;

type EditableCommandProps = {
  collapsedRows: number;
  expandedRows: number;
  hideLabel?: boolean;
  id: string;
  label: string;
  onChange: (value: string) => void;
  onCopy?: () => void;
  value: string;
};

function EditableCommand({
  collapsedRows,
  expandedRows,
  hideLabel,
  id,
  label,
  onChange,
  onCopy,
  value,
}: EditableCommandProps) {
  const [expanded, setExpanded] = useState(false);

  const copy = () => {
    void navigator.clipboard?.writeText(value);
    onCopy?.();
  };

  const isEmpty = value.trim() === "";

  return (
    <div className="editable-command">
      {!hideLabel && (
        <span className="tearsheet-command-label" aria-hidden="true">
          {label}
        </span>
      )}
      <div className={`editable-command-field${isEmpty ? " editable-command-field--invalid" : ""}`}>
        <TextArea
          className="editable-command-input"
          hideLabel
          id={id}
          invalid={isEmpty}
          invalidText="This command is required."
          labelText={label}
          onChange={(event) => onChange(event.target.value)}
          rows={expanded ? expandedRows : collapsedRows}
          value={value}
        />
        <div className="editable-command-copy">
          <CopyButton
            align="left"
            feedback="Copied"
            iconDescription={`Copy ${label}`}
            kind="ghost"
            onClick={copy}
          />
        </div>
        <Button
          aria-expanded={expanded}
          className="editable-command-toggle"
          kind="ghost"
          onClick={() => setExpanded((current) => !current)}
          renderIcon={expanded ? ChevronUp : ChevronDown}
          size="sm"
        >
          {expanded ? "Show less" : "Show more"}
        </Button>
      </div>
    </div>
  );
}

export default function DeployCollectorTearsheet({
  collectorDescription,
  collectorId,
  collectorName,
  mode = "deploy",
  onClose,
  onDone,
  onSaved,
  onSaveDetails,
  onWaitForHeartbeat,
  stepper = "vertical",
  theme = "g100",
}: DeployCollectorTearsheetProps) {
  const isCreate = mode === "create";
  const isUpgrade = mode === "upgrade";
  const isRotate = mode === "rotate";
  const isRedeploy = mode === "redeploy";
  const verticalSteps = isCreate && stepper === "vertical";
  const inlineDetails = !isCreate && !isUpgrade && !isRotate;
  const [step, setStep] = useState<"details" | "deploy">(isCreate ? "details" : "deploy");
  const [apiKey] = useState(
    () => `ck_${Math.random().toString(36).slice(2, 12)}${Math.random().toString(36).slice(2, 12)}`,
  );
  const [name, setName] = useState(collectorName);
  const [description, setDescription] = useState(collectorDescription);
  const commandList = isUpgrade ? upgradeCommands : isRotate ? rotateCommands : deploymentCommands;
  const [selectedTab, setSelectedTab] = useState(0);
  const [commands, setCommands] = useState<string[]>(() =>
    commandList.map(({ command }) => command(collectorId, apiKey)),
  );
  const [restart, setRestart] = useState(restartCommand);
  const isMounted = useRef(true);
  const descriptionWordCount = description.trim()
    ? description.trim().split(/\s+/).length
    : 0;
  const isDescriptionValid = descriptionWordCount <= 100;
  const fieldsFilled =
    name.trim() !== "" &&
    isDescriptionValid &&
    commands[selectedTab].trim() !== "" &&
    restart.trim() !== "";
  const detailsFilled = name.trim() !== "" && isDescriptionValid;
  const showOverview = !isUpgrade && !isRotate && (!isCreate || step === "details");
  const showDetails = isCreate && step === "details";
  const showDeployment = !isCreate || step === "deploy";
  // Credentials are handed over on the deployment step, so Done is the only way out.
  const hideClose = showDeployment && !isUpgrade;
  const readOnlyDetails = inlineDetails && !isRedeploy;
  const details = () => ({ name: name.trim(), description: description.trim() });

  const closeTearsheet = () => {
    isMounted.current = false;
    if (showDetails) {
      onClose();
    } else {
      // Step 2 / deployment: credentials generated, closing is treated the same as Done
      onDone(details());
      onClose();
    }
  };

  return (
    <Theme theme={theme} className="collector-tearsheet">
      <div
        className="tearsheet-shell"
        role="dialog"
        aria-modal="true"
        aria-labelledby="deploy-title"
      >
        <header className="tearsheet-header">
          <Stack gap={2}>
            <Heading id="deploy-title" className="tearsheet-title">
              {isCreate
                ? "Create network collector"
                : isUpgrade
                  ? "Upgrade network collector"
                  : isRotate
                    ? "Rotate credentials"
                    : "Deploy network collector"}
            </Heading>
            <span className="tearsheet-subtitle">
              {showDetails
                ? "Define the name and description of this collector."
                : isUpgrade
                  ? "Complete the requirements to upgrade your network collector."
                  : isRotate
                    ? "Redeploy the network collector with the new credentials to continue data collection."
                    : "Complete the requirements to deploy the network collector into your network."}
            </span>
          </Stack>
          {!hideClose && (
            <IconButton
              kind="ghost"
              label={isUpgrade ? "Close upgrade flow" : "Close deployment flow"}
              onClick={closeTearsheet}
              size="lg"
            >
              <Close />
            </IconButton>
          )}
        </header>

        <div className={`tearsheet-body${verticalSteps ? " tearsheet-body--rail" : ""}`}>
          {verticalSteps && (
            <nav className="tearsheet-rail" aria-label="Create collector steps">
              <ProgressIndicator currentIndex={step === "details" ? 0 : 1} vertical>
                <ProgressStep label="Collector details" />
                <ProgressStep label="Deploy collector" />
              </ProgressIndicator>
            </nav>
          )}
          <div className="tearsheet-main">
            <main className="tearsheet-content">
            <Stack gap={5}>
              {isCreate && !verticalSteps && (
                <ProgressIndicator currentIndex={step === "details" ? 0 : 1} spaceEqually>
                  <ProgressStep label="Collector details" />
                  <ProgressStep label="Deploy collector" />
                </ProgressIndicator>
              )}

              {showOverview && (
                <section className="tearsheet-section" aria-labelledby="collector-overview-title">
                  <Heading id="collector-overview-title" className="tearsheet-section-title">
                    Overview
                  </Heading>
                  <span className="tearsheet-body-copy">
                    The network collector runs on your own host, monitors your devices, and sends
                    that device data to Network Observability.
                  </span>
                </section>
              )}

              {(showDetails || inlineDetails) && (
                <section className="tearsheet-section" aria-labelledby="collector-details-title">
                  <Heading id="collector-details-title" className="tearsheet-section-title">
                    Collector details
                  </Heading>
                  <span className="tearsheet-body-copy">
                    Define the name and the description of this collector.
                  </span>
                  <div
                    className={`collector-fields${inlineDetails ? " collector-fields--horizontal" : ""}`}
                  >
                    {readOnlyDetails ? (
                      <>
                        <div className="collector-detail-text">
                          <span className="collector-detail-label">Name</span>
                          <span>{name}</span>
                        </div>
                        <div className="collector-detail-text">
                          <span className="collector-detail-label">Description</span>
                          <span>{description || "–"}</span>
                        </div>
                      </>
                    ) : (
                      <>
                        <TextInput
                          id="deployment-collector-name"
                          invalid={isRedeploy && name.trim() === ""}
                          invalidText="Name is required."
                          labelText="Name"
                          onChange={(event) => setName(event.target.value)}
                          placeholder="e.g. DC-West"
                          size="md"
                          value={name}
                        />
                        <TextArea
                          helperText={
                            descriptionWordCount > 0
                              ? `${descriptionWordCount}/100 words`
                              : "100 words maximum. This helps identify your collector."
                          }
                          id="deployment-collector-description"
                          invalid={!isDescriptionValid}
                          invalidText={`Description cannot exceed 100 words (${descriptionWordCount}/100 words).`}
                          labelText="Description (Optional)"
                          onChange={(event) => setDescription(event.target.value)}
                          placeholder="e.g. Primary datacenter collector in DC"
                          rows={3}
                          value={description}
                        />
                      </>
                    )}
                  </div>
                </section>
              )}

              {showDeployment && (
                <section
                  className="tearsheet-section tearsheet-deployment-section"
                  aria-labelledby="collector-deployment-title"
                >
                  <Heading id="collector-deployment-title" className="tearsheet-section-title">
                    {isRotate
                      ? "Replace current credentials"
                      : "Download collector and deploy into network"}
                  </Heading>
                  <span className="tearsheet-body-copy">
                    {isRotate
                      ? "After generating the new credentials, redeploy the network collector with the updated configuration to continue data collection. The previous deployment will stop working."
                      : isUpgrade
                        ? "Select the proper type of deployment and copy into your machine"
                        : "Select the proper type of deployment and copy the command into your machine."}
                  </span>

                  {isCreate && (
                    <InlineNotification
                      hideCloseButton
                      kind="warning"
                      lowContrast
                      subtitle="Deployment credentials are generated when the collector is created and may only be shown once. Save the deployment command before closing this screen."
                      title="Important:"
                    />
                  )}

                  <div className="deployment-command-sections">
                    <div className="deployment-tabs">
                      <Tabs
                        onChange={({ selectedIndex }) => setSelectedTab(selectedIndex)}
                        selectedIndex={selectedTab}
                      >
                        <TabList aria-label="Collector deployment type">
                          {commandList.map(({ label }) => (
                            <Tab key={label}>{label}</Tab>
                          ))}
                        </TabList>
                        <TabPanels>
                          {commandList.map(({ label }, index) => (
                            <TabPanel key={label}>
                              <EditableCommand
                                collapsedRows={6}
                                expandedRows={18}
                                hideLabel
                                id={`deployment-command-${index}`}
                                label={`${label} deployment command`}
                                onChange={(value) =>
                                  setCommands((current) =>
                                    current.map((item, i) => (i === index ? value : item)),
                                  )
                                }
                                value={commands[index]}
                              />
                            </TabPanel>
                          ))}
                        </TabPanels>
                      </Tabs>
                    </div>

                    <div className="restart-command-section">
                      <EditableCommand
                        collapsedRows={3}
                        expandedRows={8}
                        id="restart-command"
                        label="Enable podman-restart and linger to restart the collector on boot"
                        onChange={setRestart}
                        value={restart}
                      />
                    </div>
                  </div>
                </section>
              )}
            </Stack>
          </main>

          <footer className="tearsheet-footer">
            {showDetails && (
              <Button
                className="tearsheet-footer-cancel"
                kind="ghost"
                onClick={closeTearsheet}
                size="lg"
              >
                Cancel
              </Button>
            )}
            <div className="tearsheet-footer-actions">
              {showDetails ? (
                <Button
                  disabled={!detailsFilled}
                  kind="primary"
                  onClick={() => {
                    onSaveDetails?.(details());
                    setStep("deploy");
                  }}
                  size="lg"
                >
                  Save and proceed
                </Button>
              ) : (
                <Button
                  disabled={!fieldsFilled}
                  kind="primary"
                  onClick={() => {
                    onDone(details());
                    onClose();
                  }}
                  size="lg"
                >
                  Done
                </Button>
              )}
            </div>
          </footer>
        </div>
      </div>
      </div>
    </Theme>
  );
}
