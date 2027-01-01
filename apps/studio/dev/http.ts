import { createReadStream, statSync } from "node:fs";
import type { IncomingMessage, ServerResponse } from "node:http";

export class Refusal extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

export function refuseForeign(request: IncomingMessage, host: string) {
  if (request.headers.host !== host)
    throw new Refusal(403, `Host is not ${host}`);
  const origin = request.headers.origin;
  if (origin !== undefined && origin !== `http://${host}`)
    throw new Refusal(403, `Origin is not ${host}`);
  if (request.method === "POST" && origin !== `http://${host}`)
    throw new Refusal(403, `a verdict needs Origin ${host}`);
}

export function sendJson(
  response: ServerResponse,
  status: number,
  body: unknown,
) {
  response.writeHead(status, {
    "Content-Type": "application/json",
    "Cache-Control": "no-store",
  });
  response.end(JSON.stringify(body));
}

function byteRange(header: string | undefined, size: number) {
  const asked = /^bytes=(\d*)-(\d*)$/.exec(header ?? "");
  if (!asked) return { partial: false, start: 0, end: size - 1 };
  const [, from = "", to = ""] = asked;
  const start = from === "" ? Math.max(size - Number(to), 0) : Number(from);
  const end =
    from === "" || to === "" ? size - 1 : Math.min(Number(to), size - 1);
  return { partial: true, start, end };
}

export function sendMedia(
  request: IncomingMessage,
  response: ServerResponse,
  file: string,
  type = "video/mp4",
) {
  const size = statSync(file).size;
  const { partial, start, end } = byteRange(request.headers.range, size);
  if (start > end || start >= size) {
    response.writeHead(416, { "Content-Range": `bytes */${size}` });
    response.end();
    return;
  }
  response.writeHead(partial ? 206 : 200, {
    "Content-Type": type,
    "Accept-Ranges": "bytes",
    "Cache-Control": "no-cache",
    "Content-Length": end - start + 1,
    ...(partial && { "Content-Range": `bytes ${start}-${end}/${size}` }),
  });
  createReadStream(file, { start, end }).pipe(response);
}

export function statusOf(error: unknown): number {
  if (error instanceof Refusal) return error.status;
  return (error as NodeJS.ErrnoException).code === "ENOENT" ? 404 : 500;
}

const LARGEST_BODY = 65536;

function readBody(request: IncomingMessage): Promise<string> {
  return new Promise((done, fail) => {
    let body = "";
    request.setEncoding("utf8");
    request.on("data", (chunk: string) => {
      body += chunk;
      if (body.length > LARGEST_BODY) {
        fail(new Refusal(413, "body too large"));
        request.destroy();
      }
    });
    request.on("end", () => done(body));
    request.on("error", fail);
  });
}

export async function readJson(
  request: IncomingMessage,
): Promise<Record<string, unknown>> {
  if (!request.headers["content-type"]?.startsWith("application/json"))
    throw new Refusal(415, "send application/json");
  return JSON.parse(await readBody(request));
}
