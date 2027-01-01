import { createReadStream, readdirSync, readFileSync, statSync } from "node:fs";
import { appendFile } from "node:fs/promises";
import type { IncomingMessage, ServerResponse } from "node:http";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import type { Plugin } from "vite";
import { clipShelf } from "./clips";

const HERE = dirname(fileURLToPath(import.meta.url));
const DRAFTS = resolve(HERE, "../../../packages/film-assets");
const LIBRARY = process.env.STUDIO_LIBRARY ?? resolve(HERE, "../../../../..");
const VERDICTS =
  process.env.STUDIO_VERDICTS ??
  join(LIBRARY, "sessions/showcase/verdicts.jsonl");
const CLIPS = clipShelf(LIBRARY);
const DRAFT_ID = /^draft-[a-z0-9-]+$/;
const MEDIA_FILE = /^(film-\d+|clip)\.mp4$/;
const LARGEST_BODY = 65536;

interface Version {
  readonly n: number;
  readonly file: string;
  readonly source: string;
  readonly note: string;
  readonly made: string;
  readonly fps: number;
}

interface About {
  readonly title: string;
  readonly updated: number;
  readonly clip: boolean;
  readonly versions: readonly Version[];
}

interface Verdict {
  readonly title: string;
  readonly version: number;
  readonly verdict: "good" | "bad";
  readonly note: string;
  readonly time: number;
  readonly date: string;
  readonly source: string;
}

class Refusal extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

function readAbout(id: string): About {
  return JSON.parse(readFileSync(join(DRAFTS, id, "about.json"), "utf8"));
}

function draftIds(): string[] {
  return readdirSync(DRAFTS, { withFileTypes: true })
    .filter(
      (entry) =>
        DRAFT_ID.test(entry.name) &&
        statSync(join(DRAFTS, entry.name), {
          throwIfNoEntry: false,
        })?.isDirectory(),
    )
    .map((entry) => entry.name);
}

function readVerdicts(): Verdict[] {
  let text: string;
  try {
    text = readFileSync(VERDICTS, "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw error;
  }
  return text
    .split("\n")
    .filter(Boolean)
    .map((line) => JSON.parse(line));
}

function listDrafts(base: string) {
  const verdicts = readVerdicts();
  return draftIds()
    .map((id) => ({ id, about: readAbout(id) }))
    .sort((a, b) => b.about.updated - a.about.updated)
    .map(({ id, about }) => ({
      id,
      title: about.title,
      updated: about.updated,
      clip: about.clip ? `${base}__review/media/${id}/clip.mp4` : null,
      versions: about.versions.map((version) => ({
        n: version.n,
        url: `${base}__review/media/${id}/${version.file}`,
        note: version.note,
        made: version.made,
        fps: version.fps,
        verdict:
          verdicts
            .filter(
              (one) => one.title === about.title && one.version === version.n,
            )
            .at(-1) ?? null,
      })),
    }));
}

function refuseForeign(request: IncomingMessage, host: string) {
  if (request.headers.host !== host)
    throw new Refusal(403, `Host is not ${host}`);
  const origin = request.headers.origin;
  if (origin !== undefined && origin !== `http://${host}`)
    throw new Refusal(403, `Origin is not ${host}`);
  if (request.method === "POST" && origin !== `http://${host}`)
    throw new Refusal(403, `a verdict needs Origin ${host}`);
}

function sendJson(response: ServerResponse, status: number, body: unknown) {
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

function sendMedia(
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

function checkVerdict(given: Record<string, unknown>) {
  if (typeof given.draft !== "string" || !DRAFT_ID.test(given.draft))
    throw new Refusal(400, "no such draft");
  if (given.verdict !== "good" && given.verdict !== "bad")
    throw new Refusal(400, "verdict is good or bad");
  if (typeof given.note !== "string")
    throw new Refusal(400, "note is a string");
  if (typeof given.time !== "number" || !(given.time >= 0))
    throw new Refusal(400, "time is seconds into the film");
  return {
    draft: given.draft,
    verdict: given.verdict,
    note: given.note,
    time: given.time,
    version: given.version,
  };
}

async function recordVerdict(request: IncomingMessage): Promise<Verdict> {
  if (!request.headers["content-type"]?.startsWith("application/json"))
    throw new Refusal(415, "a verdict is application/json");
  const given = checkVerdict(JSON.parse(await readBody(request)));
  const about = readAbout(given.draft);
  const version = about.versions.find((one) => one.n === given.version);
  if (!version) throw new Refusal(400, "no such version");
  const verdict: Verdict = {
    title: about.title,
    version: version.n,
    verdict: given.verdict,
    note: given.note.trim(),
    time: Math.round(given.time * 1000) / 1000,
    date: new Date().toISOString(),
    source: version.source,
  };
  return writeOnce(verdict);
}

let writing: Promise<unknown> = Promise.resolve();

function writeOnce(verdict: Verdict): Promise<Verdict> {
  const done = writing.then(async () => {
    const last = readVerdicts()
      .filter(
        (one) => one.title === verdict.title && one.version === verdict.version,
      )
      .at(-1);
    if (last && last.verdict === verdict.verdict && last.note === verdict.note)
      return last;
    await appendFile(VERDICTS, `${JSON.stringify(verdict)}\n`);
    return verdict;
  });
  writing = done.catch(() => undefined);
  return done;
}

function statusOf(error: unknown): number {
  if (error instanceof Refusal) return error.status;
  return (error as NodeJS.ErrnoException).code === "ENOENT" ? 404 : 500;
}

async function answer(
  request: IncomingMessage,
  response: ServerResponse,
  host: string,
  base: string,
  url: URL,
) {
  refuseForeign(request, host);
  const route = url.pathname.slice(`${base}__review/`.length);
  const media = /^media\/([^/]+)\/([^/]+)$/.exec(route);
  if (request.method === "GET" && route === "drafts")
    return sendJson(response, 200, listDrafts(base));
  if (request.method === "POST" && route === "verdict")
    return sendJson(response, 200, await recordVerdict(request));
  if (request.method === "GET" && route === "clips")
    return sendJson(response, 200, CLIPS.list());
  if (request.method === "GET" && (route === "film" || route === "poster")) {
    const file = CLIPS.file(route, url.searchParams.get("key") ?? "");
    if (!file) throw new Refusal(404, "no such clip");
    const type = route === "film" ? "video/mp4" : "image/jpeg";
    return sendMedia(request, response, file, type);
  }
  if (request.method === "GET" && media) {
    const [, id = "", file = ""] = media;
    if (DRAFT_ID.test(id) && MEDIA_FILE.test(file))
      return sendMedia(request, response, join(DRAFTS, id, file));
  }
  throw new Refusal(404, "not found");
}

export function reviewPlugin(): Plugin {
  let base = "/";
  return {
    name: "studio-review",
    apply: "serve",
    configResolved(config) {
      base = config.base;
    },
    configureServer(server) {
      const prefix = `${base}__review/`;
      server.middlewares.use(async (request, response, next) => {
        const host = `localhost:${server.config.server.port}`;
        const url = new URL(request.originalUrl ?? "/", `http://${host}`);
        if (!url.pathname.startsWith(prefix)) return next();
        try {
          await answer(request, response, host, base, url);
        } catch (error) {
          sendJson(response, statusOf(error), {
            error: (error as Error).message,
          });
        }
      });
    },
  };
}
