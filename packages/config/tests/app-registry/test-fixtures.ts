import type { AppRegistryEntry } from "../../src/app-registry/types";
import {
  dynamicIaCanvasApp,
  dynamicIaInterfacesApp,
} from "./dynamic-service-fixtures";

export const shellApp: AppRegistryEntry = {
  id: "shell",
  mountPath: "/",
  navigationLabel: "Home",
  description: "Platform overview and entry point.",
  showInCrossSectionNavigation: false,
  status: "active",
  accessModel: { environment: "public" },
  source: {
    appPackageName: "@platform/shell",
    appDirectoryName: "shell",
    buildProfile: "static-spa",
    publicBuildEnvironment: {},
    publicBuildEnvironmentReferences: {},
  },
  origin: { kind: "cloudflare-worker", scriptName: "lucaszanoni-shell" },
};

export const usageDashboardApp: AppRegistryEntry = {
  id: "usage-dashboard",
  capabilities: ["snapshot-data"],
  mountPath: "/engineering/dotfiles/claude/usage/",
  navigationLabel: "Claude usage",
  description: "Live Claude Code token usage and cost across machines.",
  showInCrossSectionNavigation: true,
  status: "active",
  accessModel: { environment: "private", audience: { kind: "owner" } },
  source: {
    appPackageName: "@platform/usage-dashboard",
    appDirectoryName: "usage-dashboard",
    buildProfile: "static-spa",
    publicBuildEnvironment: {},
    publicBuildEnvironmentReferences: {},
  },
  origin: {
    kind: "cloudflare-worker",
    scriptName: "lucaszanoni-usage-dashboard",
  },
};

export const reportsApp: AppRegistryEntry = {
  id: "reports",
  capabilities: ["snapshot-data"],
  mountPath: "/engineering/dotfiles/reports/",
  navigationLabel: "Reports",
  description: "Generated reports hub.",
  showInCrossSectionNavigation: true,
  status: "active",
  accessModel: { environment: "private", audience: { kind: "owner" } },
  source: {
    appPackageName: "@platform/reports",
    appDirectoryName: "reports",
    buildProfile: "static-spa",
    publicBuildEnvironment: {},
    publicBuildEnvironmentReferences: {},
  },
  origin: { kind: "cloudflare-worker", scriptName: "lucaszanoni-reports" },
};

export const dbApp: AppRegistryEntry = {
  id: "db",
  mountPath: "/db/",
  navigationLabel: "Database",
  description:
    "Owner-only application attached at the edge and gated by Cloudflare Access.",
  showInCrossSectionNavigation: false,
  status: "retired",
  accessModel: { environment: "private", audience: { kind: "owner" } },
  origin: {
    kind: "external-https",
    originHost: "example.com",
    pathRewrite: "preserve",
    forwardedBasePath: "",
    trusted: false,
  },
};

export { dynamicIaCanvasApp, dynamicIaInterfacesApp };

export const ingestApp: AppRegistryEntry = {
  id: "ingest",
  capabilities: ["snapshot-ingestion"],
  mountPath: "/ingest/",
  navigationLabel: "Ingest",
  description:
    "Contract-checked ingestion api that stores producer snapshots under a registered topic.",
  showInCrossSectionNavigation: false,
  status: "active",
  accessModel: { environment: "public" },
  source: {
    appPackageName: "@platform/ingest",
    appDirectoryName: "ingest",
    buildProfile: "worker-service",
    publicBuildEnvironment: {},
    publicBuildEnvironmentReferences: {},
  },
  origin: { kind: "cloudflare-worker", scriptName: "lucaszanoni-ingest" },
};

export const stackLauncherApp: AppRegistryEntry = {
  id: "stack-launcher",
  mountPath: "/stack/",
  navigationLabel: "Stack",
  description: "Owner-only launcher for the self-hosted arr-stack apps.",
  showInCrossSectionNavigation: false,
  status: "active",
  accessModel: { environment: "private", audience: { kind: "owner" } },
  source: {
    appPackageName: "@platform/stack-launcher",
    appDirectoryName: "stack-launcher",
    buildProfile: "static-spa",
    publicBuildEnvironment: {},
    publicBuildEnvironmentReferences: {
      VITE_ARR_STACK_TAILNET_HOST: "ARR_STACK_TAILNET_HOST",
    },
  },
  origin: {
    kind: "cloudflare-worker",
    scriptName: "lucaszanoni-stack-launcher",
  },
};

export const stackWakeApp: AppRegistryEntry = {
  id: "stack-wake",
  mountPath: "/stack/wake/",
  navigationLabel: "Stack wake",
  description:
    "Owner-only endpoint that pre-starts the on-demand arr-stack services, attached at the edge and gated by Cloudflare Access.",
  showInCrossSectionNavigation: false,
  status: "active",
  accessModel: { environment: "private", audience: { kind: "owner" } },
  accessApplicationProvisioning: {
    kind: "inherited-from-parent-path",
    parentMountPath: "/stack/",
  },
  origin: {
    kind: "external-https",
    originHost: "chise-session-origin.lucaszanoni.com",
    pathRewrite: "preserve",
    forwardedBasePath: "",
    trusted: false,
  },
};

export const studioApp: AppRegistryEntry = {
  id: "studio",
  mountPath: "/studio/",
  navigationLabel: "Studio",
  description:
    "Characters, places and scenes made for short films, drawn live in the browser.",
  showInCrossSectionNavigation: true,
  status: "active",
  accessModel: { environment: "public" },
  origin: { kind: "cloudflare-worker", scriptName: "lucaszanoni-studio" },
  source: {
    appPackageName: "@platform/studio",
    appDirectoryName: "studio",
    buildProfile: "static-spa",
    publicBuildEnvironment: {},
    publicBuildEnvironmentReferences: {},
  },
};

export const studioDashboardApp: AppRegistryEntry = {
  id: "studio-dashboard",
  mountPath: "/studio/dashboard/",
  navigationLabel: "Studio dashboard",
  description:
    "Owner-only studio workspace, attached at the edge and gated by Cloudflare Access.",
  showInCrossSectionNavigation: false,
  status: "active",
  accessModel: { environment: "private", audience: { kind: "owner" } },
  origin: {
    kind: "external-https",
    originHost: "kira-session-origin.lucaszanoni.com",
    pathRewrite: "preserve",
    forwardedBasePath: "",
    trusted: true,
  },
};

export const todaysApps: readonly AppRegistryEntry[] = [
  shellApp,
  usageDashboardApp,
  reportsApp,
  dbApp,
  studioApp,
  studioDashboardApp,
  dynamicIaCanvasApp,
  dynamicIaInterfacesApp,
  stackLauncherApp,
  stackWakeApp,
  ingestApp,
];
