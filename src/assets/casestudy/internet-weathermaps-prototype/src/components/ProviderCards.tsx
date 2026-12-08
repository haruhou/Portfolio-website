import { useEffect, useState, type PointerEvent } from "react"
import SectionHeading from "./SectionHeading"
import { IconButton, Link, SelectableTile, Tag } from "@carbon/react"
import { ChevronLeft, ChevronRight, Location } from "@carbon/icons-react"
import type { ResourceType } from "../data/dashboard"

// Destinations of the "Go to" links under the section description.
// TODO: replace the CNO address with the real one.
const CNO_URL = "#"
const NS1_URL = "https://portal.ns1.com"

export type ProviderItem = {
  id: string
  name: string
  vendor: string
  status: string
  isDisrupted: boolean
  /** Starter card category. Defaults to emergency when disrupted, else healthy. */
  severity?: "healthy" | "warning" | "emergency"
  /** Mock start of an ongoing incident, shown on the featured card. */
  since?: string
  /** Mock location of the incident. The cards ignore the Region filter. */
  location?: string
  sparkline: number[]
}

export const PROVIDERS_BY_TYPE: Record<ResourceType, ProviderItem[]> = {
  Networks: [
    {
      id: "aws",
      name: "Amazon Web Services",
      vendor: "Amazon",
      status: "Connectivity disruption",
      isDisrupted: true,
      since: "Since 12:00 (45 minutes)",
      location: "Asia-Pacific",
      sparkline: [30, 28, 45, 60, 55, 75, 90, 85, 95, 80],
    },
    {
      id: "google",
      name: "Google Cloud Services",
      vendor: "Google",
      status: "General health is good",
      isDisrupted: false,
      sparkline: [20, 22, 25, 45, 30, 25, 28, 22, 24, 20],
    },
    {
      id: "azure",
      name: "Microsoft Azure",
      vendor: "Microsoft",
      status: "General health is good",
      isDisrupted: false,
      sparkline: [15, 18, 20, 22, 25, 35, 30, 32, 28, 26],
    },
    {
      id: "cloudflare",
      name: "Cloudflare",
      vendor: "Cloudflare",
      status: "DNS resolution failures",
      isDisrupted: true,
      since: "Since 11:35 (70 minutes)",
      location: "North America",
      sparkline: [18, 25, 40, 58, 66, 72, 80, 78, 86, 82],
    },
    {
      id: "akamai",
      name: "Akamai",
      vendor: "Akamai",
      status: "Elevated latency",
      isDisrupted: false,
      severity: "warning",
      sparkline: [22, 24, 20, 25, 28, 30, 26, 24, 22, 20],
    },
    {
      id: "fastly",
      name: "Fastly",
      vendor: "Fastly",
      status: "Performance degradation",
      isDisrupted: true,
      since: "Since 12:20 (25 minutes)",
      location: "Europe",
      sparkline: [25, 30, 50, 40, 70, 60, 85, 75, 80, 70],
    },
    {
      id: "cdn77",
      name: "CDN77",
      vendor: "CDN77",
      status: "General health is good",
      isDisrupted: false,
      sparkline: [40, 35, 30, 28, 30, 25, 22, 20, 18, 15],
    },
    {
      id: "gcore",
      name: "Gcore",
      vendor: "Gcore",
      status: "General health is good",
      isDisrupted: false,
      sparkline: [18, 22, 20, 26, 24, 30, 28, 25, 22, 20],
    },
    {
      id: "alibaba",
      name: "Alibaba Cloud",
      vendor: "Alibaba",
      status: "General health is good",
      isDisrupted: false,
      sparkline: [22, 20, 24, 26, 23, 28, 25, 24, 22, 21],
    },
    {
      id: "lumen",
      name: "Lumen",
      vendor: "Lumen",
      status: "General health is good",
      isDisrupted: false,
      sparkline: [20, 22, 21, 24, 23, 26, 24, 22, 21, 20],
    },
    {
      id: "cogent",
      name: "Cogent",
      vendor: "Cogent",
      status: "General health is good",
      isDisrupted: false,
      sparkline: [18, 20, 22, 21, 25, 24, 26, 23, 22, 20],
    },
    {
      id: "telia",
      name: "Telia",
      vendor: "Telia",
      status: "General health is good",
      isDisrupted: false,
      sparkline: [22, 24, 23, 25, 24, 27, 25, 23, 22, 21],
    },
    {
      id: "ntt",
      name: "NTT",
      vendor: "NTT",
      status: "General health is good",
      isDisrupted: false,
      sparkline: [19, 21, 20, 23, 25, 24, 26, 24, 22, 20],
    },
  ],
  Applications: [
    {
      id: "salesforce",
      name: "Salesforce",
      vendor: "Salesforce",
      status: "Service degradation",
      isDisrupted: true,
      since: "Since 12:00 (45 minutes)",
      location: "Europe",
      sparkline: [30, 35, 55, 65, 70, 85, 80, 90, 85, 75],
    },
    {
      id: "workday",
      name: "Workday",
      vendor: "Workday",
      status: "General health is good",
      isDisrupted: false,
      sparkline: [18, 20, 22, 25, 24, 22, 20, 18, 22, 20],
    },
    {
      id: "servicenow",
      name: "ServiceNow",
      vendor: "ServiceNow",
      status: "General health is good",
      isDisrupted: false,
      sparkline: [15, 18, 20, 22, 25, 30, 28, 26, 24, 22],
    },
    {
      id: "github",
      name: "GitHub",
      vendor: "GitHub",
      status: "Elevated error rates",
      isDisrupted: true,
      sparkline: [20, 25, 45, 60, 50, 75, 85, 80, 90, 70],
    },
    {
      id: "slack",
      name: "Slack",
      vendor: "Slack",
      status: "General health is good",
      isDisrupted: false,
      sparkline: [22, 24, 20, 25, 28, 30, 26, 24, 22, 20],
    },
    {
      id: "jira",
      name: "Jira",
      vendor: "Atlassian",
      status: "General health is good",
      isDisrupted: false,
      sparkline: [16, 18, 20, 22, 24, 28, 26, 24, 22, 20],
    },
    {
      id: "zoom",
      name: "Zoom",
      vendor: "Zoom",
      status: "Minor audio issues",
      isDisrupted: false,
      severity: "warning",
      sparkline: [25, 24, 22, 20, 22, 24, 20, 18, 22, 20],
    },
    {
      id: "office365",
      name: "Microsoft 365",
      vendor: "Microsoft",
      status: "General health is good",
      isDisrupted: false,
      sparkline: [20, 22, 24, 26, 28, 30, 28, 26, 24, 22],
    },
    {
      id: "box",
      name: "Box",
      vendor: "Box",
      status: "General health is good",
      isDisrupted: false,
      sparkline: [20, 22, 21, 24, 26, 25, 23, 24, 22, 21],
    },
    {
      id: "okta",
      name: "Okta",
      vendor: "Okta",
      status: "General health is good",
      isDisrupted: false,
      sparkline: [21, 23, 22, 24, 26, 25, 24, 23, 22, 21],
    },
    {
      id: "dropbox",
      name: "Dropbox",
      vendor: "Dropbox",
      status: "General health is good",
      isDisrupted: false,
      sparkline: [20, 22, 24, 23, 25, 27, 25, 23, 22, 20],
    },
    {
      id: "asana",
      name: "Asana",
      vendor: "Asana",
      status: "General health is good",
      isDisrupted: false,
      sparkline: [18, 21, 20, 23, 24, 26, 25, 23, 21, 20],
    },
    {
      id: "notion",
      name: "Notion",
      vendor: "Notion",
      status: "General health is good",
      isDisrupted: false,
      sparkline: [22, 20, 23, 25, 24, 26, 24, 22, 23, 21],
    },
  ],
  Infrastructure: [
    {
      id: "cisco",
      name: "Cisco Meraki",
      vendor: "Cisco",
      status: "Packet loss anomaly",
      isDisrupted: false,
      severity: "warning",
      sparkline: [25, 30, 48, 62, 58, 78, 88, 82, 92, 78],
    },
    {
      id: "juniper",
      name: "Juniper Networks",
      vendor: "Juniper",
      status: "General health is good",
      isDisrupted: false,
      sparkline: [18, 20, 22, 24, 26, 28, 26, 24, 22, 20],
    },
    {
      id: "paloalto",
      name: "Palo Alto Networks",
      vendor: "Palo Alto",
      status: "Elevated CPU load",
      isDisrupted: false,
      severity: "warning",
      sparkline: [15, 18, 20, 22, 25, 30, 28, 26, 24, 22],
    },
    {
      id: "fortinet",
      name: "Fortinet",
      vendor: "Fortinet",
      status: "General health is good",
      isDisrupted: false,
      sparkline: [20, 22, 24, 25, 24, 22, 20, 18, 22, 20],
    },
    {
      id: "arista",
      name: "Arista Networks",
      vendor: "Arista",
      status: "General health is good",
      isDisrupted: false,
      sparkline: [22, 24, 20, 25, 28, 30, 26, 24, 22, 20],
    },
    {
      id: "f5",
      name: "F5 BIG-IP",
      vendor: "F5",
      status: "Latency spike detected",
      isDisrupted: false,
      severity: "warning",
      sparkline: [28, 32, 52, 45, 68, 62, 86, 78, 82, 72],
    },
    {
      id: "ns1",
      name: "NS1 DNS",
      vendor: "IBM",
      status: "General health is good",
      isDisrupted: false,
      sparkline: [16, 18, 20, 22, 24, 26, 24, 22, 20, 18],
    },
    {
      id: "infoblox",
      name: "Infoblox",
      vendor: "Infoblox",
      status: "General health is good",
      isDisrupted: false,
      sparkline: [18, 22, 20, 26, 24, 30, 28, 25, 22, 20],
    },
    {
      id: "aruba",
      name: "HPE Aruba",
      vendor: "HPE",
      status: "General health is good",
      isDisrupted: false,
      sparkline: [19, 21, 23, 22, 25, 24, 26, 23, 22, 20],
    },
    {
      id: "nokia",
      name: "Nokia",
      vendor: "Nokia",
      status: "General health is good",
      isDisrupted: false,
      sparkline: [20, 22, 21, 24, 23, 25, 24, 22, 21, 20],
    },
    {
      id: "ciena",
      name: "Ciena",
      vendor: "Ciena",
      status: "General health is good",
      isDisrupted: false,
      sparkline: [19, 21, 23, 22, 24, 26, 24, 23, 21, 20],
    },
    {
      id: "extreme",
      name: "Extreme Networks",
      vendor: "Extreme",
      status: "General health is good",
      isDisrupted: false,
      sparkline: [21, 23, 22, 25, 24, 26, 25, 23, 22, 21],
    },
    {
      id: "ubiquiti",
      name: "Ubiquiti",
      vendor: "Ubiquiti",
      status: "General health is good",
      isDisrupted: false,
      sparkline: [20, 22, 24, 23, 25, 24, 26, 23, 22, 20],
    },
  ],
}

/**
 * Major incidents are the providers with an ongoing incident (`since`). They
 * get their own large cards; everything else is a starter card. Each resource
 * type has its own scenario: Networks has three, Applications one and
 * Infrastructure none (only minor warnings).
 */
export const majorIncidentsOf = (resourceType: ResourceType) =>
  PROVIDERS_BY_TYPE[resourceType].filter((item) => item.since)

function ProviderLogo({ id, name }: { id: string; name: string }) {
  switch (id) {
    case "aws":
      return (
        <svg viewBox="0 0 32 20" width="22" height="14" fill="none">
          <path
            d="M7.4 9.6c-.6 0-1.1.2-1.5.5-.4.4-.6.9-.6 1.5 0 .6.2 1.1.5 1.5.4.4.9.5 1.5.5.7 0 1.2-.2 1.6-.6.4-.4.6-.9.6-1.5 0-.7-.2-1.2-.6-1.6-.4-.5-1-.8-1.5-.8zm-4.3 2c0-1 .4-1.9 1.1-2.6.7-.7 1.7-1.1 2.8-1.1.8 0 1.5.2 2.1.7V8.1h1.5v6.2H9.2v-.8c-.6.6-1.3.9-2.2.9-1 0-1.9-.4-2.6-1.1-.9-.8-1.3-1.7-1.3-2.7z"
            fill="#232F3E"
          />
          <path
            d="M14.5 5.5h1.6l1.7 6.4 1.7-6.4h1.4l1.7 6.4 1.7-6.4h1.5l-2.4 8.8h-1.6l-1.6-6.1-1.6 6.1h-1.6L14.5 5.5z"
            fill="#232F3E"
          />
          <path
            d="M28.3 11.7c-.5-.2-1-.3-1.6-.3-.6 0-1 .1-1.3.4-.3.2-.4.5-.4.8 0 .3.1.6.4.8.3.2.7.3 1.3.5.9.2 1.6.5 2 .9.4.4.6.9.6 1.6 0 .9-.3 1.6-1 2.1-.7.5-1.6.8-2.7.8-1 0-1.9-.2-2.7-.6l.5-1.3c.7.4 1.4.6 2.2.6.6 0 1.1-.1 1.4-.4.3-.2.5-.6.5-.9 0-.3-.1-.6-.4-.8-.3-.2-.8-.4-1.4-.5-.9-.2-1.5-.5-1.9-.9-.4-.4-.6-.9-.6-1.6 0-.8.3-1.5 1-2 .7-.5 1.5-.7 2.5-.7.9 0 1.7.2 2.4.5l-.5 1.4z"
            fill="#232F3E"
          />
          <path
            d="M28.5 16.5c-4.2 3.1-10.4 4.7-15.6 4.7-7.3 0-13.8-2.7-18.8-7.2-.4-.4 0-.9.5-.6 5 2.9 11.2 4.6 17.5 4.6 4.7 0 9.8-1.1 14.5-3.5.7-.4 1.3.3.9.7z"
            fill="#FF9900"
          />
          <path
            d="M29.8 15.2c-.5-.7-3.4-.3-4.7-.2-.4 0-.5-.3-.1-.6 2.4-1.7 6.3-1.2 6.8-.7.4.5-.1 4.4-2.4 6.3-.4.3-.7.1-.5-.3.7-1.1 1.4-3.8.9-4.5z"
            fill="#FF9900"
          />
        </svg>
      )
    case "google":
      return (
        <svg viewBox="0 0 24 24" width="16" height="16">
          <path
            d="M19.35 10.04C18.67 6.59 15.64 4 12 4 9.11 4 6.6 5.64 5.35 8.04 2.34 8.36 0 10.91 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96z"
            fill="#4285F4"
          />
          <path
            d="M19 14h-1.5c0-3.04-2.46-5.5-5.5-5.5-1.64 0-3.11.72-4.13 1.87L6.44 8.94C7.81 7.43 9.79 6.5 12 6.5c4.14 0 7.5 3.36 7.5 7.5H19z"
            fill="#EA4335"
          />
          <path
            d="M12 6.5c-2.21 0-4.19.93-5.56 2.44L4.97 7.47C6.72 5.56 9.22 4.38 12 4.38v2.12z"
            fill="#FBBC05"
          />
          <path
            d="M6 20c-3.31 0-6-2.69-6-6 0-2.97 2.16-5.43 5.03-5.91l1.43 1.43C4.64 9.77 3.5 11.25 3.5 13c0 2.21 1.79 4 4 4h11.5v3H6z"
            fill="#34A853"
          />
        </svg>
      )
    case "azure":
      return (
        <svg viewBox="0 0 24 24" width="16" height="16">
          <path d="M13.05 2.5l-5.7 10.25 4.35 3.75 6.8-14h-5.45z" fill="#0078D4" />
          <path d="M7.35 12.75L1.5 19.5h8.1l2.4-3.75-4.65-3z" fill="#50E6FF" />
          <path d="M9.6 19.5h12.9l-4.05-5.5-6.45 2.5-2.4 3z" fill="#0078D4" />
          <path d="M18.45 14l4.05 5.5H9.6l3.45-3 5.4-2.5z" fill="#1490DF" />
        </svg>
      )
    case "cloudflare":
      return (
        <svg viewBox="0 0 24 24" width="16" height="16">
          <path
            d="M18.24 10.84A6.002 6.002 0 007.03 8.44 4.5 4.5 0 002.5 12.5c0 .3.03.6.09.89A5.498 5.498 0 006.5 19h12a4.5 4.5 0 004.5-4.5c0-2.2-1.58-4.04-3.69-4.42l-.07.76.93.08a3.7 3.7 0 013.33 3.68 3.7 3.7 0 01-3.7 3.7H6.5a4.7 4.7 0 01-4.7-4.7c0-.23.02-.45.06-.68l.14-.7-.7-.15A3.7 3.7 0 014 9a3.7 3.7 0 013.7-3.7c.3 0 .6.04.88.11l.7.18.25-.68A5.2 5.2 0 0114.4 3a5.2 5.2 0 015.17 4.69l.13 1.13 1.12.18A3.7 3.7 0 0124 12.5a3.7 3.7 0 01-3.7 3.7h-2.06v-1.5H20.3a2.2 2.2 0 002.2-2.2 2.2 2.2 0 00-2.02-2.19l-1.78-.18-.34-1.75A3.7 3.7 0 0014.7 6.5a3.7 3.7 0 00-3.66 3.14l-.27 1.63-1.63-.35A2.2 2.2 0 008.6 11c0 1.22.98 2.2 2.2 2.2h7.44v1.5z"
            fill="#F38020"
          />
        </svg>
      )
    case "akamai":
      return (
        <svg viewBox="0 0 24 24" width="16" height="16">
          <path
            d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 16.5c-3.6 0-6.5-2.9-6.5-6.5 0-1.8.7-3.4 1.9-4.6l1.4 1.4C9 9.6 8.5 10.7 8.5 12c0 2.5 2 4.5 4.5 4.5 1.3 0 2.4-.5 3.2-1.3l1.4 1.4c-1.2 1.2-2.8 1.9-4.6 1.9z"
            fill="#0096D6"
          />
          <path
            d="M15.5 8.5c1.2 1 2 2.4 2 4 0 .7-.2 1.4-.5 2l1.6 1c.6-.9.9-2 .9-3 0-2.4-1.2-4.5-3-5.8l-1 1.8z"
            fill="#FF9900"
          />
          <circle cx="12" cy="12" r="2.5" fill="#0096D6" />
        </svg>
      )
    case "fastly":
      return (
        <svg viewBox="0 0 32 16" width="24" height="12">
          <text
            x="0"
            y="13"
            fontFamily="'IBM Plex Sans', Arial, sans-serif"
            fontSize="14"
            fontWeight="bold"
            fill="#FF282D"
            letterSpacing="-0.5"
          >
            fastly
          </text>
        </svg>
      )
    case "cdn77":
      return (
        <svg viewBox="0 0 24 24" width="16" height="16">
          <path
            d="M12 2L3 7v10l9 5 9-5V7l-9-5zm0 2.3l6.5 3.6-2.8 1.6L12 7.7 8.3 9.5 5.5 7.9 12 4.3zM4.8 9.5l6.2 3.4v6.8L4.8 16.3V9.5zm8.4 10.2v-6.8l6-3.3v6.7l-6 3.4z"
            fill="#FFA800"
          />
          <circle cx="12" cy="12" r="3" fill="#161616" />
        </svg>
      )
    case "gcore":
      return (
        <svg viewBox="0 0 24 24" width="16" height="16">
          <path
            d="M12 2a10 10 0 100 20 10 10 0 000-20zm0 17.5a7.5 7.5 0 110-15 7.5 7.5 0 010 15zm1.5-6.5h3.5v2.2h-5.7V8.8h5.7V11H13.5v2z"
            fill="#FF5900"
          />
        </svg>
      )
    case "salesforce":
      return (
        <svg viewBox="0 0 24 24" width="18" height="18">
          <path
            d="M10.2 4.5a5.5 5.5 0 014.8 2.8 4.8 4.8 0 013.2 0 4.2 4.2 0 013.6 4.1c0 .2 0 .4-.1.6a4.8 4.8 0 011.8 3.8 5 5 0 01-5 5H6.2A4.7 4.7 0 011.5 16a4.8 4.8 0 012.3-4.1 4.5 4.5 0 01-.1-1 5.3 5.3 0 015.3-5.3c.4 0 .8 0 1.2.1v-.2z"
            fill="#00A1E0"
          />
        </svg>
      )
    case "workday":
      return (
        <svg viewBox="0 0 24 24" width="16" height="16">
          <path
            d="M12 2a10 10 0 1010 10A10 10 0 0012 2zm-1 14.5l-3.5-7h2.2l2.3 5.2 2.3-5.2h2.2l-3.5 7h-2z"
            fill="#005CB9"
          />
          <circle cx="12" cy="6" r="1.5" fill="#E28225" />
        </svg>
      )
    case "servicenow":
      return (
        <svg viewBox="0 0 24 24" width="16" height="16">
          <circle cx="12" cy="12" r="9" stroke="#81B5A1" strokeWidth="2.5" fill="none" />
          <circle cx="12" cy="12" r="4" fill="#032D42" />
        </svg>
      )
    case "github":
      return (
        <svg viewBox="0 0 24 24" width="16" height="16" fill="#24292E">
          <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" />
        </svg>
      )
    case "slack":
      return (
        <svg viewBox="0 0 24 24" width="16" height="16">
          <path d="M5.042 15.165a2.528 2.528 0 01-2.52-2.523 2.52 2.52 0 012.52-2.52h2.52v2.52c0 1.394-1.127 2.523-2.52 2.523z" fill="#E01E5A" />
          <path d="M6.31 15.165a2.528 2.528 0 012.521-2.523 2.52 2.52 0 012.52 2.523v6.313A2.528 2.528 0 018.832 24a2.52 2.52 0 01-2.52-2.522v-6.313z" fill="#E01E5A" />
          <path d="M8.832 5.042a2.528 2.528 0 01-2.521-2.52A2.52 2.52 0 018.832 0a2.528 2.528 0 012.52 2.522v2.52H8.832z" fill="#36C5F0" />
          <path d="M8.832 6.31a2.528 2.528 0 012.52 2.522 2.52 2.52 0 01-2.52 2.521H2.52A2.528 2.528 0 010 8.832a2.52 2.52 0 012.52-2.521h6.312z" fill="#36C5F0" />
          <path d="M18.956 8.832a2.528 2.528 0 012.522 2.521 2.52 2.52 0 01-2.522 2.52h-2.52v-2.52c0-1.395 1.127-2.521 2.52-2.521z" fill="#2EB67D" />
          <path d="M17.688 8.832a2.528 2.528 0 01-2.52 2.521 2.52 2.52 0 01-2.521-2.521V2.52A2.528 2.528 0 0115.167 0a2.52 2.52 0 012.521 2.522v6.31z" fill="#2EB67D" />
          <path d="M15.167 18.956a2.528 2.528 0 012.521 2.522A2.52 2.52 0 0115.167 24a2.528 2.528 0 01-2.52-2.522v-2.522h2.52z" fill="#ECB22E" />
          <path d="M15.167 17.688a2.528 2.528 0 01-2.52-2.521 2.52 2.52 0 012.52-2.522h6.312A2.528 2.528 0 0124 15.167a2.52 2.52 0 01-2.521 2.521h-6.312z" fill="#ECB22E" />
        </svg>
      )
    case "jira":
      return (
        <svg viewBox="0 0 24 24" width="16" height="16">
          <path d="M11.5 2.5L2 12l9.5 9.5 9.5-9.5-9.5-9.5z" fill="#0052CC" />
          <path d="M11.5 6.5L6 12l5.5 5.5 5.5-5.5-5.5-5.5z" fill="#2684FF" />
        </svg>
      )
    case "zoom":
      return (
        <svg viewBox="0 0 24 24" width="16" height="16">
          <rect x="2" y="6" width="14" height="12" rx="3" fill="#2D8CFF" />
          <path d="M16 10l5-3v10l-5-3v-4z" fill="#2D8CFF" />
        </svg>
      )
    case "office365":
      return (
        <svg viewBox="0 0 24 24" width="16" height="16">
          <rect x="2" y="2" width="9" height="9" fill="#F25022" />
          <rect x="13" y="2" width="9" height="9" fill="#7FBA00" />
          <rect x="2" y="13" width="9" height="9" fill="#00A4EF" />
          <rect x="13" y="13" width="9" height="9" fill="#FFB900" />
        </svg>
      )
    case "cisco":
      return (
        <svg viewBox="0 0 24 24" width="16" height="16">
          <path d="M3 13v3m3-5v8m3-6v4m3-8v10m3-8v6m3-6v8m3-5v3" stroke="#049FD9" strokeWidth="2" strokeLinecap="round" />
        </svg>
      )
    case "juniper":
      return (
        <svg viewBox="0 0 24 24" width="16" height="16">
          <path d="M4 6h16L12 18 4 6z" fill="#2E7E9E" />
        </svg>
      )
    case "paloalto":
      return (
        <svg viewBox="0 0 24 24" width="16" height="16">
          <path d="M12 2l8 8-8 8-8-8 8-8z" fill="#FA582D" />
          <circle cx="12" cy="12" r="3" fill="white" />
        </svg>
      )
    case "fortinet":
      return (
        <svg viewBox="0 0 24 24" width="16" height="16">
          <rect x="3" y="3" width="7" height="7" rx="1" fill="#EE3124" />
          <rect x="14" y="3" width="7" height="7" rx="1" fill="#EE3124" />
          <rect x="3" y="14" width="7" height="7" rx="1" fill="#EE3124" />
          <rect x="14" y="14" width="7" height="7" rx="1" fill="#EE3124" />
        </svg>
      )
    case "arista":
      return (
        <svg viewBox="0 0 24 24" width="16" height="16">
          <path d="M12 3l9 16H3l9-16z" fill="#00355F" />
          <path d="M12 8l5 9H7l5-9z" fill="#009BD9" />
        </svg>
      )
    case "f5":
      return (
        <svg viewBox="0 0 24 24" width="16" height="16">
          <circle cx="12" cy="12" r="10" fill="#E2231A" />
          <text x="7" y="16" fill="white" fontSize="12" fontWeight="bold" fontFamily="Arial">f5</text>
        </svg>
      )
    case "ns1":
      return (
        <svg viewBox="0 0 24 24" width="16" height="16">
          <rect x="2" y="4" width="20" height="16" rx="2" fill="#0F62FE" />
          <text x="4" y="16" fill="white" fontSize="10" fontWeight="bold" fontFamily="Arial">NS1</text>
        </svg>
      )
    case "infoblox":
      return (
        <svg viewBox="0 0 24 24" width="16" height="16">
          <path d="M12 2L4 7v10l8 5 8-5V7l-8-5z" fill="#43B02A" />
        </svg>
      )
    case "alibaba":
      return (
        <svg viewBox="0 0 24 24" width="16" height="16">
          <rect x="2" y="6" width="20" height="12" rx="3" fill="none" stroke="#FF6A00" strokeWidth="2.4" />
        </svg>
      )
    case "box":
      return (
        <svg viewBox="0 0 24 24" width="16" height="16">
          <rect x="2" y="4" width="20" height="16" rx="2" fill="#0061D5" />
          <text x="5.5" y="16" fill="white" fontSize="10" fontWeight="bold" fontFamily="Arial">box</text>
        </svg>
      )
    case "aruba":
      return (
        <svg viewBox="0 0 24 24" width="16" height="16">
          <rect x="2" y="4" width="20" height="16" rx="2" fill="#01A982" />
          <text x="4" y="16" fill="white" fontSize="9" fontWeight="bold" fontFamily="Arial">HPE</text>
        </svg>
      )
    default:
      // Providers without a brand logo get their initial on a neutral badge.
      return (
        <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
          <rect x="2" y="2" width="20" height="20" rx="4" fill="#e0e0e0" />
          <text x="12" y="16.5" textAnchor="middle" fill="#161616" fontSize="12" fontWeight="600" fontFamily="Arial">
            {name.charAt(0)}
          </text>
        </svg>
      )
  }
}

const SEVERITY_COLORS = {
  healthy: { stroke: "#198038", fill: "#24a148" },
  warning: { stroke: "#b28600", fill: "#f1c21b" },
  emergency: { stroke: "#da1e28", fill: "#da1e28" },
}

function Sparkline({
  points,
  severity,
  id,
  inverse = false,
}: {
  points: number[]
  severity: keyof typeof SEVERITY_COLORS
  id: string
  /** White line, for use on the solid red incident card. */
  inverse?: boolean
}) {
  const width = 84
  const height = 28
  const min = Math.min(...points)
  const max = Math.max(...points)
  const range = max - min || 1
  const coords = points.map((p, i) => {
    const x = (i / (points.length - 1)) * width
    const y = height - 3 - ((p - min) / range) * (height - 6)
    return { x, y }
  })

  let d = `M ${coords[0].x} ${coords[0].y}`
  for (let i = 0; i < coords.length - 1; i++) {
    const p0 = coords[i]
    const p1 = coords[i + 1]
    const cx = (p0.x + p1.x) / 2
    d += ` C ${cx} ${p0.y}, ${cx} ${p1.y}, ${p1.x} ${p1.y}`
  }
  const areaD = `${d} L ${width} ${height} L 0 ${height} Z`

  const strokeColor = inverse ? "#ffffff" : SEVERITY_COLORS[severity].stroke
  const fillColor = inverse ? "#ffffff" : SEVERITY_COLORS[severity].fill

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="provider-sparkline"
      preserveAspectRatio="none"
      width={width}
      height={height}
    >
      <defs>
        <linearGradient id={`grad-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={fillColor} stopOpacity="0.28" />
          <stop offset="100%" stopColor={fillColor} stopOpacity="0.0" />
        </linearGradient>
      </defs>
      <path d={areaD} fill={`url(#grad-${id})`} />
      <path
        d={d}
        fill="none"
        stroke={strokeColor}
        strokeWidth="1.5"
        vectorEffect="non-scaling-stroke"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

const TIMELINE_BARS = 36 // last 3 hours, 5 minutes per bar

/** Smooth path through (x, y) points, in the same style as the starter sparklines. */
function smoothPath(coords: { x: number; y: number }[]) {
  let d = `M ${coords[0].x} ${coords[0].y}`
  for (let i = 0; i < coords.length - 1; i++) {
    const p0 = coords[i]
    const p1 = coords[i + 1]
    const cx = (p0.x + p1.x) / 2
    d += ` C ${cx} ${p0.y}, ${cx} ${p1.y}, ${p1.x} ${p1.y}`
  }
  return d
}

/**
 * Sparkline for the incident card, over the last 3 hours. The line is muted
 * until the incident starts and red from then on. Hovering shows the value at
 * that moment.
 */
function IncidentTimeline({
  points,
  since,
  id,
}: {
  points: number[]
  since?: string
  id: string
}) {
  const [hover, setHover] = useState<number | null>(null)
  const minutes = Number(since?.match(/\((\d+)\s*minutes?\)/)?.[1] ?? 45)
  const incidentBars = Math.min(
    TIMELINE_BARS - 1,
    Math.max(1, Math.round(minutes / 5)),
  )
  const firstIncident = TIMELINE_BARS - incidentBars
  const max = Math.max(...points)

  const heights = Array.from({ length: TIMELINE_BARS }, (_, i) => {
    if (i < firstIncident) {
      // Calm baseline with a little deterministic variation.
      return 14 + ((i * 7) % 5) * 3
    }
    const t = (i - firstIncident) / Math.max(1, incidentBars - 1)
    const idx = t * (points.length - 1)
    const lo = Math.floor(idx)
    const hi = Math.min(points.length - 1, lo + 1)
    const value = points[lo] + (points[hi] - points[lo]) * (idx - lo)
    return Math.max(24, (value / max) * 100)
  })

  const coords = heights.map((h, i) => ({
    x: (i / (TIMELINE_BARS - 1)) * 100,
    y: 100 - h * 0.92,
  }))
  const calm = smoothPath(coords.slice(0, firstIncident + 1))
  const incident = smoothPath(coords.slice(firstIncident))
  const last = coords[coords.length - 1]
  const start = coords[firstIncident]
  const area = `${incident} L ${last.x} 100 L ${start.x} 100 Z`

  const handleMove = (event: PointerEvent<HTMLDivElement>) => {
    const bounds = event.currentTarget.getBoundingClientRect()
    const ratio = (event.clientX - bounds.left) / bounds.width
    setHover(
      Math.max(0, Math.min(TIMELINE_BARS - 1, Math.round(ratio * (TIMELINE_BARS - 1)))),
    )
  }

  const hovered = hover === null ? null : coords[hover]
  const agoMinutes = hover === null ? 0 : (TIMELINE_BARS - 1 - hover) * 5
  const when =
    agoMinutes === 0
      ? "Now"
      : agoMinutes >= 60
        ? `${Math.floor(agoMinutes / 60)} h ${agoMinutes % 60 ? `${agoMinutes % 60} min ` : ""}ago`
        : `${agoMinutes} min ago`

  return (
    <div className="incident-timeline">
      <div
        className="incident-timeline-plot"
        onPointerMove={handleMove}
        onPointerLeave={() => setHover(null)}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
        >
          <defs>
            <linearGradient id={`incident-grad-${id}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ff3b30" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#ff3b30" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d={area} fill={`url(#incident-grad-${id})`} />
          <path
            d={calm}
            className="incident-line incident-line--calm"
            fill="none"
            vectorEffect="non-scaling-stroke"
          />
          <path
            d={incident}
            className="incident-line incident-line--active"
            fill="none"
            vectorEffect="non-scaling-stroke"
          />
          {hovered && (
            <line
              className="incident-hover-line"
              x1={hovered.x}
              x2={hovered.x}
              y1="0"
              y2="100"
              vectorEffect="non-scaling-stroke"
            />
          )}
        </svg>
        {hovered && hover !== null && (
          <>
            <span
              className={`incident-hover-dot${
                hover >= firstIncident ? " incident-hover-dot--active" : ""
              }`}
              style={{ left: `${hovered.x}%`, top: `${hovered.y}%` }}
            />
            <div
              className="incident-tooltip"
              role="tooltip"
              style={
                hovered.x > 55
                  ? { right: `calc(${100 - hovered.x}% + 10px)` }
                  : { left: `calc(${hovered.x}% + 10px)` }
              }
            >
              <strong>Impact {Math.round(heights[hover])}%</strong>
              <span>
                {when}
                {hover >= firstIncident ? " · incident" : ""}
              </span>
            </div>
          </>
        )}
      </div>
      <div className="incident-timeline-axis" aria-hidden="true">
        <span>3h ago</span>
        <span
          className="incident-timeline-start"
          style={{ right: `${(incidentBars / TIMELINE_BARS) * 100}%` }}
        >
          Started {minutes} min ago
        </span>
        <span>Now</span>
      </div>
    </div>
  )
}

type ProviderCardsProps = {
  resourceType: ResourceType
  selectedFilters: string[]
  onToggleFilter: (name: string) => void
  title: string
  description: string
  expanded: boolean
  onToggle: () => void
}

/**
 * The global band, which the Region filter does not change:
 * 1. one large card per major incident (none when everything is healthy),
 * 2. starter cards below that narrow the rest of the dashboard.
 */
export default function ProviderCards({
  resourceType,
  selectedFilters,
  onToggleFilter,
  title,
  description,
  expanded,
  onToggle,
}: ProviderCardsProps) {
  const items = PROVIDERS_BY_TYPE[resourceType] ?? PROVIDERS_BY_TYPE.Networks
  const majors = majorIncidentsOf(resourceType)
  const others = items.filter((item) => !majors.includes(item))

  // The starter cards are shown 8 at a time (4 x 2); the arrows browse the rest.
  const PAGE_SIZE = 8
  const pageCount = Math.max(1, Math.ceil(others.length / PAGE_SIZE))
  const [page, setPage] = useState(0)
  useEffect(() => setPage(0), [resourceType])
  const current = Math.min(page, pageCount - 1)
  const visible = others.slice(current * PAGE_SIZE, (current + 1) * PAGE_SIZE)

  const renderTile = (item: ProviderItem, isFeatured: boolean) => {
    const isSelected = selectedFilters.includes(item.name)
    const tone = isFeatured ? "incident" : "starter"
    const severity =
      item.severity ?? (item.isDisrupted ? "emergency" : "healthy")
    return (
      <SelectableTile
        key={item.id}
        id={`provider-${resourceType}-${item.id}`}
        className={`provider-tile provider-tile--${tone}${
          isFeatured ? "" : ` provider-sev--${severity}`
        }`}
        selected={isSelected}
        onChange={() => onToggleFilter(item.name)}
        title={`${item.name}, ${item.status}`}
        aria-label={`${item.name}, ${item.status}`}
      >
        {isFeatured && (
          <div className="provider-hero-tags">
            <Tag className="provider-incident-tag" type="red" size="sm">
              Ongoing degradation
            </Tag>
            {item.location && (
              <Tag
                className="provider-region-tag"
                type="gray"
                size="sm"
                renderIcon={Location}
                title={`Affected region: ${item.location}`}
              >
                {item.location}
              </Tag>
            )}
          </div>
        )}
        <div className="provider-chip-identity">
          <div className="provider-chip-icon">
            <ProviderLogo id={item.id} name={item.name} />
          </div>
          <span className="provider-chip-name">{item.name}</span>
        </div>
        {/* Healthy starter cards say nothing; only issues get a status line. */}
        {(isFeatured || severity !== "healthy") && (
          <span
            className={`provider-chip-status-text ${
              item.isDisrupted ? "disrupted" : ""
            }`}
          >
            {isFeatured && item.since ? item.since : item.status}
          </span>
        )}
        <div className="provider-chip-sparkline">
          {isFeatured ? (
            <IncidentTimeline
              points={item.sparkline}
              since={item.since}
              id={`${resourceType}-${item.id}`}
            />
          ) : (
            <Sparkline
              points={item.sparkline}
              severity={severity}
              id={`${resourceType}-${item.id}`}
              inverse={isFeatured}
            />
          )}
        </div>
      </SelectableTile>
    )
  }

  // The arrows sit in the section header, to the left of the accordion toggle.
  const nav = expanded && (
    <div className="glance-narrow-nav">
      <span className="glance-narrow-page" aria-live="polite">
        {current + 1} / {pageCount}
      </span>
      <IconButton
        kind="ghost"
        size="sm"
        label="Previous cards"
        align="bottom"
        disabled={current === 0}
        onClick={() => setPage(current - 1)}
      >
        <ChevronLeft />
      </IconButton>
      <IconButton
        kind="ghost"
        size="sm"
        label="Next cards"
        align="bottom"
        disabled={current >= pageCount - 1}
        onClick={() => setPage(current + 1)}
      >
        <ChevronRight />
      </IconButton>
    </div>
  )

  return (
    <>
      <SectionHeading
        title={title}
        description={description}
        links={
          <>
            <Link href={CNO_URL} target="_blank" rel="noreferrer" size="sm">
              Go to CNO
            </Link>
            <Link href={NS1_URL} target="_blank" rel="noreferrer" size="sm">
              Go to NS1
            </Link>
          </>
        }
        actions={nav}
        expanded={expanded}
        onToggle={onToggle}
      />
      {expanded && (
        <div className="section-body">
          <div
            className={`glance${majors.length === 1 ? " glance--side" : ""}`}
            role="group"
            aria-label="Across all regions"
          >
            {majors.length > 0 && (
              <div
                className="glance-incidents"
                role="group"
                aria-label="Major incidents"
              >
                {majors.map((item) => renderTile(item, true))}
              </div>
            )}
            <div
              className="provider-grid"
              role="group"
              aria-label="Narrow by"
            >
              {visible.map((item) => renderTile(item, false))}
            </div>
          </div>
        </div>
      )}
    </>
  )
}
