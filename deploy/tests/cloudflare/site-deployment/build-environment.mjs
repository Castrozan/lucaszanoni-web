import assert from "node:assert/strict";
import { test } from "node:test";
import { createSiteDeploymentPlan } from "../../../cloudflare/application-deployment.mjs";
import {
  edgeProductionConfiguration,
  twoApplicationRegistry,
} from "./fixtures.mjs";

test("fails before deployment on missing adapters and an edge router overwrite", () => {
  const unsupported = twoApplicationRegistry().map((application) =>
    application.id === "shell"
      ? {
          ...application,
          source: {
            ...application.source,
            buildProfile: "unsupported-profile",
          },
        }
      : application,
  );
  assert.throws(
    () =>
      createSiteDeploymentPlan(
        edgeProductionConfiguration,
        unsupported,
        "/repository",
      ),
    /static-spa build adapter/,
  );
  const reserved = twoApplicationRegistry().map((application) =>
    application.id === "shell"
      ? {
          ...application,
          origin: {
            ...application.origin,
            scriptName: "lucaszanoni-edge-router",
          },
        }
      : application,
  );
  assert.throws(
    () =>
      createSiteDeploymentPlan(
        edgeProductionConfiguration,
        reserved,
        "/repository",
      ),
    /overwrite/,
  );
});
