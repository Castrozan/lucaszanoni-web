import assert from "node:assert/strict";
import { test } from "node:test";
import { appRegistry } from "../../../packages/config/src/app-registry.ts";
import {
  createApplicationBuildEnvironment,
  createSiteDeploymentPlan,
} from "../../cloudflare/application-deployment.mjs";
import { createEdgeProductionConfiguration } from "../../edge-router/edge-production-configuration.mjs";

const remainingStaticApplications = [
  {
    id: "shell",
    mountPath: "/",
    accessModel: { environment: "public" },
  },
  {
    id: "usage-dashboard",
    mountPath: "/engineering/dotfiles/claude/usage/",
    accessModel: { environment: "private", audience: { kind: "owner" } },
  },
  {
    id: "reports",
    mountPath: "/engineering/dotfiles/reports/",
    accessModel: { environment: "private", audience: { kind: "owner" } },
  },
  {
    id: "workspace",
    mountPath: "/workspace/",
    accessModel: { environment: "private", audience: { kind: "owner" } },
  },
];

const remainingStaticApplicationIds = remainingStaticApplications.map(
  (application) => application.id,
);

const workerApplicationIds = [
  "cockpit",
  "shell",
  "usage-dashboard",
  "reports",
  "workspace",
  "stack-launcher",
  "studio",
];

const edgeProductionConfiguration = createEdgeProductionConfiguration({
  dotcomCanonical: true,
  kiraSessionTunnel: true,
  rinSessionTunnel: true,
});

function findApplication(identifier) {
  return appRegistry.find((application) => application.id === identifier);
}

function planFor(registry) {
  return createSiteDeploymentPlan(
    edgeProductionConfiguration,
    registry,
    "/repository",
    {
      snapshotDatabaseId: "00000000-0000-0000-0000-000000000001",
    },
  );
}

test("the four remaining static apps are canonical Cloudflare Worker targets", () => {
  for (const expected of remainingStaticApplications) {
    const application = findApplication(expected.id);
    assert.ok(application, `${expected.id} is registered`);
    assert.equal(application.status, "active");
    assert.equal(application.mountPath, expected.mountPath);
    assert.deepEqual(application.accessModel, expected.accessModel);
    assert.deepEqual(application.origin, {
      kind: "cloudflare-worker",
      scriptName: `lucaszanoni-${expected.id}`,
    });
    assert.equal(application.source.appPackageName, `@platform/${expected.id}`);
    assert.equal(application.source.appDirectoryName, expected.id);
    assert.equal(application.source.buildProfile, "static-spa");
  }
});

test("Workspace resolves the real compute flag and machine endpoint even when the caller supplies false", () => {
  const workspace = findApplication("workspace");
  const environment = createApplicationBuildEnvironment(workspace.source, {
    COCKPIT_WORKSPACE_MACHINES: "machines",
    VITE_COCKPIT_REAL_COMPUTE: "false",
  });
  assert.equal(environment.VITE_COCKPIT_REAL_COMPUTE, "true");
  assert.equal(environment.VITE_COCKPIT_WORKSPACE_MACHINES, "machines");
});

test("each remaining static app is its own Worker asset service with public endpoints disabled", () => {
  const plan = planFor(appRegistry);
  const staticApplications = plan.applications.filter(
    (application) => application.source.buildProfile === "static-spa",
  );
  assert.deepEqual(
    staticApplications.map((application) => application.applicationId).sort(),
    [...workerApplicationIds].sort(),
  );
  const assetDirectories = staticApplications.map(
    (application) => application.configuration.assets.directory,
  );
  assert.equal(new Set(assetDirectories).size, workerApplicationIds.length);
  for (const identifier of remainingStaticApplicationIds) {
    const application = plan.applications.find(
      (candidate) => candidate.applicationId === identifier,
    );
    assert.ok(application, `${identifier} is deployed as a Worker`);
    const configuration = application.configuration;
    assert.equal(configuration.name, `lucaszanoni-${identifier}`);
    assert.equal(
      configuration.assets.directory,
      `/repository/apps/${identifier}/dist`,
    );
    assert.equal(configuration.assets.binding, "ASSETS");
    assert.equal(
      configuration.assets.not_found_handling,
      "single-page-application",
    );
    assert.equal(configuration.assets.run_worker_first, true);
    assert.equal(configuration.workers_dev, false);
    assert.equal(configuration.preview_urls, false);
    assert.equal(
      Object.hasOwn(configuration.vars, "EDGE_SHARED_SECRET"),
      false,
    );
  }
});

test("the public shell binds the root route to its Worker", () => {
  const plan = planFor(appRegistry);
  const edgeRoutes = JSON.parse(plan.edgeConfiguration.vars.EDGE_ROUTES);
  assert.equal(Object.hasOwn(edgeRoutes, "shell"), false);
  assert.ok(
    plan.edgeConfiguration.services.some(
      (service) =>
        service.binding === "APP_SHELL" &&
        service.service === "lucaszanoni-shell",
    ),
  );
  assert.deepEqual(
    edgeRoutes.workerServicePrefixes,
    [
      ["/engineering/dotfiles/claude/usage/", "APP_USAGE_DASHBOARD"],
      ["/engineering/dotfiles/reports/", "APP_REPORTS"],
      ["/dynamic-ia-interfaces/", "APP_DYNAMIC_IA_INTERFACES"],
      ["/dynamic-ia-canvas/", "APP_DYNAMIC_IA_CANVAS"],
      ["/workspace/", "APP_WORKSPACE"],
      ["/cockpit/", "APP_COCKPIT"],
      ["/ingest/", "APP_INGEST"],
      ["/studio/", "APP_STUDIO"],
      ["/stack/", "APP_STACK_LAUNCHER"],
      ["/", "APP_SHELL"],
    ].map(([prefix, binding]) => ({ prefix, binding })),
  );
  assert.equal(Object.hasOwn(edgeRoutes, "prefixes"), false);
});

test("registry external origins and cockpit session tunnels route through the edge", () => {
  const edgeRoutes = JSON.parse(
    planFor(appRegistry).edgeConfiguration.vars.EDGE_ROUTES,
  );
  assert.deepEqual(
    edgeRoutes.externalHttpsPrefixes.map(
      (route) => `${route.prefix} ${route.originHost} ${route.pathRewrite}`,
    ),
    [
      "/cockpit/kira-session/ kira-session-origin.lucaszanoni.com strip-mount-path",
      "/cockpit/lifecycle chise-session-origin.lucaszanoni.com preserve",
      "/cockpit/rin-session/ rin-session-origin.lucaszanoni.com strip-mount-path",
      "/cockpit/terminal-session/ chise-session-origin.lucaszanoni.com preserve",
      "/db/ example.com preserve",
      "/stack/wake/ chise-session-origin.lucaszanoni.com preserve",
    ],
  );
  assert.deepEqual(edgeRoutes.subdomains, []);
  assert.deepEqual(edgeRoutes.aliasRedirect, {
    canonicalHost: "lucaszanoni.com",
    statusCode: 301,
  });
  assert.equal(
    planFor(appRegistry).edgeConfiguration.vars.EDGE_SHARED_SECRET_HEADER_NAME,
    "X-Edge-Auth",
  );
});
