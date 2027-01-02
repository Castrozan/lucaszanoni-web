import { type FSWatcher, readFileSync, watch } from "node:fs";
import type { ServerResponse } from "node:http";
import { extname, join } from "node:path";
import type { Plugin } from "vite";
import type { Board, Film, OpenSession } from "../src/dashboard/board";
import {
  isClip,
  isFilm,
  isProof,
  makersOfDrafts,
  optionFiles,
  readBest,
  readCredits,
  readFilms,
  readFocus,
  readLessons,
  readLevels,
  RANKING,
  readOptions,
  readRanking,
  readWays,
} from "./dashboard/films";
import { isMeter, readMeter } from "./dashboard/costs";
import { readChoices, recordChoice } from "./dashboard/choices";
import { keepWriting, startWriting } from "./dashboard/writing";
import { isQueued, readQueue } from "./dashboard/queue";
import { forgetPictures } from "./dashboard/pictures";
import { pictureOf, readSessions, REGISTRY } from "./dashboard/sessions";
import { quoted } from "./dashboard/transcripts";
import { Refusal, refuseForeign, sendJson, sendMedia, statusOf } from "./http";
import { DRAFTS, LIBRARY, listDrafts } from "./reviewPlugin";

const SETTLE = 250;
const LOOK_AGAIN = 20_000;
const TYPES: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".mp4": "video/mp4",
};
const SOURCE =
  /^(types\.json|(STANDING|EXPERIMENTS|INVENTORY)\.md|sessions\/showcase\/(films\.json|(verdicts|drafts)\.jsonl)|sessions\/dashboard\/(options\/[\w-]+\.json|(focus|credits|films-made)\.json|said\.jsonl)|sessions\/types\/ranking\/rows\/[\w-]+\.json|sessions\/([a-z0-9-]+\/)+[A-Z-]+\.md)$/;

function readBoard(base: string, changed: () => void): Board {
  const broken: string[] = [];
  const part = <T>(name: string, read: () => T, without: T): T => {
    try {
      return read();
    } catch (error) {
      broken.push(`${name}: ${(error as Error).message}`);
      return without;
    }
  };
  const drafts = part("Drafts", () => listDrafts(base), []).flatMap((draft) => {
    const last = draft.versions.at(-1);
    return last ? [{ draft, last }] : [];
  });
  const queue = part("Plan", readQueue, { films: [], system: [] });
  const makers = part("Makers", makersOfDrafts, new Map<string, string>());
  const reviews = new Map(drafts.map(({ draft }) => [draft.title, draft.id]));
  const films = part<Film[] | null>(
    "Films",
    () =>
      readFilms().map((film) => ({
        ...film,
        review: reviews.get(film.title) ?? null,
      })),
    null,
  );
  const levels = films ? part("Levels", () => readLevels(films), []) : [];
  const options = part("Options", optionFiles, []).map((file) =>
    part(file, () => readOptions(file), { models: [], subscriptions: [] }),
  );
  return {
    sessions: part<OpenSession[]>(
      "Sessions",
      () =>
        readSessions(
          base,
          drafts.map(({ draft, last }) => ({
            maker: makers.get(draft.title),
            source: last.source,
            url: last.url,
            made: Date.parse(last.made),
            judged: last.verdict !== null,
          })),
          [...queue.films, ...queue.system],
          changed,
        ),
      [],
    ),
    focus: part("Focus", readFocus, null),
    waiting: drafts
      .filter(({ last }) => !last.verdict)
      .map(({ draft, last }) => ({
        id: draft.id,
        title: draft.title,
        version: last.n,
        made: last.made,
      })),
    levels,
    films: films ?? [],
    best: part("Best films", () => readBest(films ?? []), []),
    lessons: part("Lessons", () => readLessons(films ?? []), []),
    credits: part("Credits", readCredits, null),
    models: options.flatMap((one) => one.models),
    subscriptions: options.flatMap((one) => one.subscriptions),
    ranking: part("Ranking", readRanking, []),
    choices: part("Choices", readChoices, []),
    queue,
    ways: part("Ways forward", () => readWays(levels), []),
    broken,
  };
}

function liveBoard(base: () => string) {
  const pages = new Set<ServerResponse>();
  let watchers: FSWatcher[] = [];
  let timer: NodeJS.Timeout | undefined;
  let settling: NodeJS.Timeout | undefined;
  let last = "";

  const look = () => {
    settling = undefined;
    const now = JSON.stringify(readBoard(base(), changed));
    if (now === last) return;
    last = now;
    for (const page of pages) page.write(`data: ${now}\n\n`);
  };
  const keepAlive = () => {
    for (const page of pages) page.write(":\n\n");
    look();
  };
  const changed = () => {
    if (pages.size > 0) settling ??= setTimeout(look, SETTLE);
  };
  const start = () => {
    watchers = [
      watch(LIBRARY, changed),
      watch(join(LIBRARY, "sessions/showcase"), changed),
      watch(join(LIBRARY, "sessions/dashboard"), { recursive: true }, changed),
      watch(join(LIBRARY, RANKING), changed),
      watch(DRAFTS, { recursive: true }, changed),
      watch(REGISTRY, changed),
    ];
    timer = setInterval(keepAlive, LOOK_AGAIN);
  };
  const stop = () => {
    for (const watcher of watchers) watcher.close();
    watchers = [];
    clearInterval(timer);
    clearTimeout(settling);
    settling = undefined;
    forgetPictures();
  };

  return (response: ServerResponse) => {
    response.writeHead(200, {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-store",
    });
    pages.add(response);
    if (pages.size === 1) start();
    last = JSON.stringify(readBoard(base(), changed));
    response.write(`data: ${last}\n\n`);
    response.on("close", () => {
      pages.delete(response);
      if (pages.size === 0) stop();
    });
  };
}

function sendText(response: ServerResponse, text: string): void {
  response.writeHead(200, {
    "Content-Type": "text/plain; charset=utf-8",
    "Cache-Control": "no-store",
  });
  response.end(text);
}

export function dashboardPlugin(): Plugin {
  let base = "/";
  const joinLive = liveBoard(() => base);
  return {
    name: "studio-dashboard",
    apply: "serve",
    configResolved(config) {
      base = config.base;
    },
    configureServer(server) {
      const prefix = `${base}dashboard/__dashboard/`;
      startWriting(() => readBoard(base, () => undefined).sessions);
      server.middlewares.use(async (request, response, next) => {
        const host = `localhost:${server.config.server.port}`;
        const url = new URL(request.originalUrl ?? "/", `http://${host}`);
        if (!url.pathname.startsWith(prefix)) return next();
        const asked = (name: string) => url.searchParams.get(name) ?? "";
        try {
          refuseForeign(request, host);
          const route = url.pathname.slice(prefix.length);
          if (request.method === "POST") {
            if (route === "write")
              return sendJson(response, 200, await keepWriting(request, base));
            const { sessions } = readBoard(base, () => undefined);
            if (route === "choose")
              return sendJson(
                response,
                200,
                await recordChoice(request, sessions),
              );
          }
          if (request.method !== "GET") throw new Refusal(405, "only GET");
          if (route === "events") return joinLive(response);
          if (isMeter(route)) {
            const text = await readMeter(route);
            response.writeHead(200, {
              "Content-Type": "application/json",
              "Cache-Control": "no-store",
            });
            return response.end(text);
          }
          if (route === "picture") {
            const file = pictureOf(asked("session"))?.file;
            if (!file) throw new Refusal(404, "no picture");
            return sendMedia(
              request,
              response,
              file,
              TYPES[extname(file).toLowerCase()],
            );
          }
          if (route === "film") {
            const file = asked("file");
            if (!isFilm(file) && !isClip(file) && !isQueued(file))
              throw new Refusal(404, "no such film");
            return sendMedia(
              request,
              response,
              join(LIBRARY, file),
              TYPES[extname(file).toLowerCase()],
            );
          }
          if (route === "source") {
            if (!SOURCE.test(asked("file")))
              throw new Refusal(404, "no such source");
            return sendText(
              response,
              readFileSync(join(LIBRARY, asked("file")), "utf8"),
            );
          }
          if (route === "words") {
            const words =
              isProof(asked("from")) && (await quoted(asked("from")));
            if (!words) throw new Refusal(404, "those words were not found");
            return sendText(response, words);
          }
          throw new Refusal(404, "not found");
        } catch (error) {
          response.writeHead(statusOf(error), {
            "Content-Type": "text/plain; charset=utf-8",
          });
          response.end((error as Error).message);
        }
      });
    },
  };
}
