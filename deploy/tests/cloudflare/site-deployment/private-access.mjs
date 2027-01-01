import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { createSiteDeploymentPlan } from "../../../cloudflare/application-deployment.mjs";
import { assertPrivateApplicationAccess } from "../../../cloudflare/private-application-access.mjs";
import { appRegistry, edgeProductionConfiguration } from "./fixtures.mjs";

test("active production deploys the registry through Cloudflare without GCP authentication or apply", () => {
  const production = readFileSync(
    new URL("../../../../.github/workflows/ci.yml", import.meta.url),
    "utf8",
  );
  assert.doesNotMatch(
    production,
    /google-github-actions\/auth|terraform.*apply|gcloud|deploy-app.sh/,
  );
  assert.match(production, /node deploy\/cloudflare\/deploy-site.mjs/);
});

test("private apps require an existing non-bypass Access perimeter before rollout", () => {
  const applications = createSiteDeploymentPlan(
    edgeProductionConfiguration,
    appRegistry,
    "/repository",
  ).applications;
  const gate = {
    domain: "lucaszanoni.com/engineering/dotfiles/claude/usage",
    type: "self_hosted",
    policies: [{ decision: "allow" }],
  };
  assert.doesNotThrow(() =>
    assertPrivateApplicationAccess(applications, [gate], "lucaszanoni.com"),
  );
  assert.throws(
    () => assertPrivateApplicationAccess(applications, [], "lucaszanoni.com"),
    /requires an existing/,
  );
  assert.throws(
    () =>
      assertPrivateApplicationAccess(
        applications,
        [{ ...gate, policies: [{ decision: "bypass" }] }],
        "lucaszanoni.com",
      ),
    /non-bypass/,
  );
  assert.throws(
    () => assertPrivateApplicationAccess(applications, [gate], undefined),
    /CLOUDFLARE_SITE_HOSTNAME/,
  );
});

test("private routing preserves deliberate public child exceptions but cannot inherit a bypass", () => {
  const application = createSiteDeploymentPlan(
    edgeProductionConfiguration,
    appRegistry,
    "/repository",
  ).applications[0];
  const allow = {
    domain: "lucaszanoni.com/engineering/dotfiles/claude/usage",
    type: "self_hosted",
    policies: [{ decision: "allow" }],
  };
  const bypass = {
    domain: "lucaszanoni.com/engineering/dotfiles/claude/usage/public.json",
    type: "self_hosted",
    policies: [{ decision: "bypass" }],
  };
  assert.doesNotThrow(() =>
    assertPrivateApplicationAccess(
      [application],
      [allow, bypass],
      "lucaszanoni.com",
    ),
  );
  const inherited = {
    ...application,
    mountPath: "/engineering/dotfiles/claude/usage/public.json/private/",
    accessApplicationProvisioning: {
      kind: "inherited-from-parent-path",
      parentMountPath: "/engineering/dotfiles/claude/usage/",
    },
  };
  assert.throws(
    () =>
      assertPrivateApplicationAccess(
        [inherited],
        [allow, bypass],
        "lucaszanoni.com",
      ),
    /inherit an Access bypass/,
  );
});
