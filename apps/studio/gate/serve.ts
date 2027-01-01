import { createReadStream } from "node:fs";
import {
  createServer,
  request as ask,
  type IncomingMessage,
  type OutgoingHttpHeaders,
  type ServerResponse,
} from "node:http";
import { extname, join } from "node:path";
import { BUILT, keepBuilding } from "./build.ts";
import { ownerCheck } from "./login.ts";

function setting(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set`);
  return value;
}

const SITE = setting("STUDIO_GATE_SITE");
const PORT = Number(setting("STUDIO_GATE_PORT"));
const LOCAL = new URL(setting("STUDIO_GATE_LOCAL"));
const loginEnds = ownerCheck({
  issuer: setting("STUDIO_GATE_ISSUER"),
  audience: setting("STUDIO_GATE_AUDIENCE"),
  owner: setting("STUDIO_GATE_OWNER"),
});

const HOME = "/studio/dashboard";
const DATA = [`${HOME}/__dashboard/`, `${HOME}/__review/`];
const ASSET = /^\/studio\/(dashboard\/assets\/[\w.-]+)$/;
const SENT = ["accept", "content-length", "content-type", "range"];
const TYPES: Record<string, string> = {
  ".css": "text/css",
  ".jpg": "image/jpeg",
  ".js": "text/javascript",
  ".mp4": "video/mp4",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
};
const PRIVATE = {
  "cache-control": "private, no-store",
  "content-security-policy": "frame-ancestors 'self'",
  "x-content-type-options": "nosniff",
};

function nothing(response: ServerResponse, status: number): void {
  response.writeHead(status, { ...PRIVATE, "content-length": 0 });
  response.end();
}

function sendBuilt(
  response: ServerResponse,
  file: string,
  headers: OutgoingHttpHeaders,
): void {
  const stream = createReadStream(join(BUILT, file));
  stream.on("error", () => nothing(response, 404));
  stream.on("open", () => {
    response.writeHead(200, { ...PRIVATE, ...headers });
    stream.pipe(response);
  });
}

function passOn(
  request: IncomingMessage,
  response: ServerResponse,
  path: string,
): void {
  const headers: OutgoingHttpHeaders = { host: LOCAL.host };
  for (const name of SENT)
    if (request.headers[name]) headers[name] = request.headers[name];
  if (request.method === "POST") headers["origin"] = LOCAL.origin;
  const local = ask(
    new URL(path, LOCAL),
    { method: request.method, headers },
    (answer) => {
      response.writeHead(answer.statusCode!, { ...answer.headers, ...PRIVATE });
      answer.pipe(response);
      answer.on("error", () => response.destroy());
    },
  );
  local.on("error", () =>
    response.headersSent ? response.destroy() : nothing(response, 503),
  );
  response.on("close", () => local.destroy());
  request.pipe(local);
}

async function answer(
  request: IncomingMessage,
  response: ServerResponse,
): Promise<void> {
  let ends: number;
  try {
    ends = await loginEnds(request);
  } catch (error) {
    console.error("refused", (error as Error).message);
    return nothing(response, 401);
  }
  const { pathname, search } = new URL(request.url ?? "/", SITE);
  const reads = request.method === "GET";
  if (!reads && request.method !== "POST") return nothing(response, 405);
  if (!reads && request.headers.origin !== SITE) return nothing(response, 403);
  if (DATA.some((prefix) => pathname.startsWith(prefix))) {
    const end = setTimeout(() => response.destroy(), ends - Date.now());
    response.on("close", () => clearTimeout(end));
    return passOn(request, response, pathname + search);
  }
  if (!reads) return nothing(response, 405);
  const asset = ASSET.exec(pathname)?.[1];
  if (asset)
    return sendBuilt(response, asset, {
      "cache-control": "private, max-age=31536000, immutable",
      "content-type": TYPES[extname(asset)] ?? "application/octet-stream",
    });
  if (pathname === HOME || pathname.startsWith(`${HOME}/`))
    return sendBuilt(response, "index.html", {
      "content-type": "text/html; charset=utf-8",
    });
  nothing(response, 404);
}

await keepBuilding();
createServer((request, response) => {
  answer(request, response).catch((error: Error) => {
    console.error(error.message);
    if (response.headersSent) response.destroy();
    else nothing(response, 500);
  });
}).listen(PORT, "127.0.0.1", () => console.log(`gate on ${PORT}`));
