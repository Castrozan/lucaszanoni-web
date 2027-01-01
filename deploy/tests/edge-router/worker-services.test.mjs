import assert from "node:assert/strict";
import { test } from "node:test";
import edgeRouterWorker from "../../edge-router/edge-router-worker.mjs";
import staticApplicationWorker from "../../cloudflare/static-application-worker.mjs";

function createEnvironment() {
  const assetRequests = [];
  const applicationEnvironment = (id, mountPath) => ({
    APPLICATION_MOUNT_PATH: mountPath,
    ASSETS: {
      async fetch(request) {
        assetRequests.push({ id, request });
        return new Response(id);
      },
    },
  });
  const reports = applicationEnvironment("reports", "/reports/");
  const shell = applicationEnvironment("shell", "/");
  return {
    assetRequests,
    environment: {
      EDGE_ROUTES: JSON.stringify({
        workerServicePrefixes: [
          { prefix: "/reports/", binding: "APP_REPORTS" },
          { prefix: "/", binding: "APP_SHELL" },
        ],
        externalHttpsPrefixes: [
          {
            prefix: "/reports/terminal-session/",
            originHost: "bridge.example.com",
            pathRewrite: "strip-mount-path",
            forwardedBasePath: "/",
            trusted: true,
          },
        ],
      }),
      EDGE_SHARED_SECRET_HEADER_NAME: "X-Edge-Auth",
      EDGE_SHARED_SECRET: "test-secret",
      APP_REPORTS: {
        fetch: (request) => staticApplicationWorker.fetch(request, reports),
      },
      APP_SHELL: {
        fetch: (request) => staticApplicationWorker.fetch(request, shell),
      },
    },
  };
}

for (const path of [
  "/reports/",
  "/reports/dashboard",
  "/reports/assets/app.js?v=1",
]) {
  test(`serves ${path} through its isolated private app service`, async () => {
    const { environment, assetRequests } = createEnvironment();
    const response = await edgeRouterWorker.fetch(
      new Request(`https://lucaszanoni.com${path}`),
      environment,
    );
    assert.equal(await response.text(), "reports");
    const assetUrl = new URL(assetRequests[0].request.url);
    assert.equal(
      assetUrl.pathname + assetUrl.search,
      path === "/reports/" ? "/index.html" : path.slice("/reports".length),
    );
  });
}

test("canonicalizes the bare app mount while preserving the query", async () => {
  const { environment, assetRequests } = createEnvironment();
  const response = await edgeRouterWorker.fetch(
    new Request("https://lucaszanoni.com/reports?view=docs"),
    environment,
  );
  assert.equal(response.status, 308);
  assert.equal(
    response.headers.get("Location"),
    "https://lucaszanoni.com/reports/?view=docs",
  );
  assert.equal(assetRequests.length, 0);
});

test("isolates public and private fallbacks even with an encoded namespace path", async () => {
  const { environment, assetRequests } = createEnvironment();
  for (const [path, id] of [
    ["/", "shell"],
    ["/about", "shell"],
    ["/reports-other/", "shell"],
    ["/reports/docs", "reports"],
    ["/%72eports/index.html", "shell"],
  ]) {
    const response = await edgeRouterWorker.fetch(
      new Request(`https://lucaszanoni.com${path}`),
      environment,
    );
    assert.equal(await response.text(), id);
    assert.equal(assetRequests.at(-1).id, id);
  }
});

test("a nested external route under a private app keeps the upgrade and identity headers", async () => {
  const { environment, assetRequests } = createEnvironment();
  const originalFetch = globalThis.fetch;
  let upstreamRequest;
  globalThis.fetch = async (request) => {
    upstreamRequest = request;
    return new Response("upstream");
  };
  try {
    const response = await edgeRouterWorker.fetch(
      new Request("https://lucaszanoni.com/reports/terminal-session/attach", {
        headers: {
          Upgrade: "websocket",
          "Cf-Access-Jwt-Assertion": "identity",
        },
      }),
      environment,
    );
    assert.equal(await response.text(), "upstream");
    assert.equal(assetRequests.length, 0);
    assert.equal(new URL(upstreamRequest.url).hostname, "bridge.example.com");
    assert.equal(upstreamRequest.headers.get("Upgrade"), "websocket");
    assert.equal(
      upstreamRequest.headers.get("Cf-Access-Jwt-Assertion"),
      "identity",
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("fails closed when a declared app service is absent", async () => {
  const { environment } = createEnvironment();
  delete environment.APP_REPORTS;
  assert.equal(
    (
      await edgeRouterWorker.fetch(
        new Request("https://lucaszanoni.com/reports/"),
        environment,
      )
    ).status,
    503,
  );
});

test("private asset adapters reject requests outside their mount", async () => {
  const result = await staticApplicationWorker.fetch(
    new Request("https://lucaszanoni.com/public"),
    {
      APPLICATION_MOUNT_PATH: "/reports/",
      ASSETS: {
        fetch: () => {
          throw new Error("must not read private assets");
        },
      },
    },
  );
  assert.equal(result.status, 404);
});
