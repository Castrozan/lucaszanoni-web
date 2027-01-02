import { readdirSync, readFileSync, statSync } from "node:fs";
import { appendFile } from "node:fs/promises";
import type { IncomingMessage, ServerResponse } from "node:http";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import type { Plugin } from "vite";
import { clipShelf } from "./clips";
import { openVerdicts, type OpenVerdict } from "./dashboard/open";
import { Refusal, refuseForeign, sendJson, sendMedia, statusOf } from "./http";

const HERE = dirname(fileURLToPath(import.meta.url));
export const DRAFTS = resolve(HERE, "../../../packages/film-assets");
export const LIBRARY =
  process.env.STUDIO_LIBRARY ?? resolve(HERE, "../../../../..");
export const VERDICTS =
  process.env.STUDIO_VERDICTS ??
  join(LIBRARY, "sessions/showcase/verdicts.jsonl");
const SPOKEN = join(LIBRARY, "sessions/dashboard/said.jsonl");
const CLIPS = clipShelf(LIBRARY);
const DRAFT_ID = /^draft-[a-z0-9-]+$/;
const MEDIA_FILE = /^(film-\d+|clip)\.mp4$/;

interface Version {
  readonly n: number;
  readonly file: string;
  readonly source: string;
  readonly what: string;
  readonly why: string;
  readonly judge: string;
  readonly told: {
    readonly understood: number;
    readonly strangers: number;
    readonly words: string;
  } | null;
  readonly made: string;
  readonly fps: number;
}

interface About {
  readonly title: string;
  readonly updated: number;
  readonly clip: boolean;
  readonly beside: string | null;
  readonly versions: readonly Version[];
}

export interface Verdict {
  readonly title: string;
  readonly version: number;
  readonly verdict: "good" | "bad" | "mixed";
  readonly note: string;
  readonly time: number;
  readonly date: string;
  readonly source: string;
}

interface Spoken {
  readonly title: string;
  readonly time: string;
  readonly word: Verdict["verdict"];
  readonly words: string;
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

function readLines<T>(file: string): T[] {
  let text: string;
  try {
    text = readFileSync(file, "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw error;
  }
  return text
    .split("\n")
    .filter(Boolean)
    .map((line) => JSON.parse(line));
}

const recorded = () => readLines<Verdict>(VERDICTS);

export const readVerdicts = (): Verdict[] => [
  ...recorded(),
  ...openVerdicts("draft").map((open) => ({
    title: open.title,
    version: open.version,
    verdict: open.word,
    note: open.words,
    time: open.seconds,
    date: open.changed,
    source: open.source,
  })),
];

function spokenOn({ title, versions }: About): Verdict[] {
  return readLines<Spoken>(SPOKEN)
    .filter((one) => one.title === title)
    .flatMap(({ time, word, words }) => {
      const heard = versions
        .filter((one) => Date.parse(one.made) <= Date.parse(time))
        .at(-1);
      if (!heard) return [];
      const { n: version, source } = heard;
      return [
        {
          title,
          version,
          verdict: word,
          note: words,
          time: 0,
          date: time,
          source,
        },
      ];
    });
}

const verdictsOn = (about: About) =>
  [
    ...readVerdicts().filter((one) => one.title === about.title),
    ...spokenOn(about),
  ].sort((a, b) => Date.parse(a.date) - Date.parse(b.date));

export function listDrafts(base: string) {
  return draftIds()
    .map((id) => ({ id, about: readAbout(id) }))
    .map((one) => ({ ...one, verdicts: verdictsOn(one.about) }))
    .sort((a, b) => b.about.updated - a.about.updated)
    .map(({ id, about, verdicts }) => ({
      id,
      title: about.title,
      updated: about.updated,
      clip: about.clip
        ? `${base}dashboard/__review/media/${id}/clip.mp4`
        : null,
      beside: about.beside,
      versions: about.versions.map((version) => ({
        n: version.n,
        url: `${base}dashboard/__review/media/${id}/${version.file}`,
        source: version.source,
        what: version.what,
        why: version.why,
        judge: version.judge,
        told: version.told,
        made: version.made,
        fps: version.fps,
        verdict:
          verdicts.filter((one) => one.version === version.n).at(-1) ?? null,
      })),
    }));
}

export const recordVerdict = ({
  title,
  version,
  source,
  word,
  words,
  seconds,
}: Omit<OpenVerdict, "word"> & { readonly word: "good" | "bad" }) =>
  writeOnce({
    title,
    version,
    verdict: word,
    note: words,
    time: Math.round(seconds * 1000) / 1000,
    date: new Date().toISOString(),
    source,
  });

let writing: Promise<unknown> = Promise.resolve();

function writeOnce(verdict: Verdict): Promise<Verdict> {
  const done = writing.then(async () => {
    const last = recorded()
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

async function answer(
  request: IncomingMessage,
  response: ServerResponse,
  host: string,
  base: string,
  url: URL,
) {
  refuseForeign(request, host);
  const route = url.pathname.slice(`${base}dashboard/__review/`.length);
  const media = /^media\/([^/]+)\/([^/]+)$/.exec(route);
  if (request.method === "GET" && route === "drafts")
    return sendJson(response, 200, listDrafts(base));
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
      const prefix = `${base}dashboard/__review/`;
      const shared = [`${base}review`, `${base}clip`];
      server.middlewares.use(async (request, response, next) => {
        const host = `localhost:${server.config.server.port}`;
        const url = new URL(request.originalUrl ?? "/", `http://${host}`);
        if (shared.includes(url.pathname.replace(/\/$/, ""))) {
          const page = url.pathname.slice(base.length);
          response.writeHead(302, {
            Location: `${base}dashboard/${page}${url.search}`,
          });
          return response.end();
        }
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
