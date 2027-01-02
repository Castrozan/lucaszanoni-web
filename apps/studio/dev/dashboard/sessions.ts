import { existsSync, readdirSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { LIBRARY } from "../reviewPlugin";
import type { OpenSession, Planned } from "../../src/dashboard/board";
import { forgetPictures, newestPicture, type Picture } from "./pictures";
import { briefOf, lastWordsIn, transcriptOf } from "./transcripts";

export const REGISTRY = join(homedir(), ".claude/sessions");
const LONGEST = 220;

interface Registered {
  readonly pid: number;
  readonly sessionId: string;
  readonly cwd: string;
  readonly name?: string;
  readonly status?: string;
  readonly waitingFor?: string;
  readonly startedAt: number;
  readonly statusUpdatedAt?: number;
  readonly entrypoint?: string;
}

function isAlive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

function registered(): Registered[] {
  return readdirSync(REGISTRY)
    .filter((name) => /^\d+\.json$/.test(name))
    .flatMap((name) => {
      try {
        return [
          JSON.parse(readFileSync(join(REGISTRY, name), "utf8")) as Registered,
        ];
      } catch {
        return [];
      }
    })
    .filter(
      (one) =>
        one.entrypoint === "cli" &&
        (one.cwd === LIBRARY || one.cwd.startsWith(`${LIBRARY}/`)) &&
        isAlive(one.pid),
    );
}

const plain = (words: string) =>
  words
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/[*`]/g, "")
    .replace(/\s+/g, " ")
    .trim();

function short(words: string): string {
  const clean = plain(words);
  if (clean.length <= LONGEST) return clean;
  return `${clean.slice(0, clean.lastIndexOf(" ", LONGEST))} …`;
}

const labelled = (words: string, label: string) =>
  new RegExp(`\\*\\*${label}:\\*\\*\\s*(.+)`).exec(words)?.[1] ?? null;

const firstLine = (words: string) =>
  words.split("\n").find((line) => plain(line)) ?? "";

export interface ShownDraft {
  readonly maker: string | undefined;
  readonly source: string;
  readonly url: string;
  readonly made: number;
  readonly judged: boolean;
}

function draftsOf(
  session: string,
  root: string,
  drafts: readonly ShownDraft[],
): ShownDraft[] {
  const made = drafts.filter(
    ({ maker }) => maker !== undefined && session.startsWith(maker),
  );
  return made.length > 0
    ? made
    : drafts.filter(({ source }) => source.startsWith(`${root}/`));
}

function stateOf(
  one: Registered,
  words: string,
  hasDraft: boolean,
): Pick<OpenSession, "state" | "words"> {
  if (one.waitingFor || one.status === "waiting")
    return {
      state: "you",
      words: short(one.waitingFor || firstLine(words) || "A question"),
    };
  if (one.status === "busy")
    return { state: "working", words: short(firstLine(words)) };
  const next = labelled(words, "Next");
  const doing = labelled(words, "Doing");
  if (next?.includes("?")) return { state: "you", words: short(next) };
  if (hasDraft) return { state: "you", words: "" };
  if (doing) return { state: "job", words: short(doing) };
  return { state: "stopped", words: short(next ?? firstLine(words)) };
}

function titleOf(brief: string | null, fallback: string): string {
  if (!brief || !existsSync(brief)) return fallback;
  const heading = /^# (.+)$/m.exec(readFileSync(brief, "utf8"))?.[1];
  return heading ? plain(heading) : fallback;
}

const pictures = new Map<string, Picture>();

export const pictureOf = (session: string) => pictures.get(session) ?? null;

export function readSessions(
  base: string,
  drafts: readonly ShownDraft[],
  plan: readonly Planned[],
  changed: () => void,
): OpenSession[] {
  const roots = new Set<string>();
  pictures.clear();
  const all = registered().map((one) => {
    const transcript =
      transcriptOf(LIBRARY, one.sessionId) ??
      transcriptOf(one.cwd, one.sessionId);
    const brief = transcript ? briefOf(transcript) : null;
    const folder =
      /\/(?:sessions|handoffs)\/([^/]+)\//.exec(brief ?? "")?.[1] ??
      one.name ??
      one.sessionId.slice(0, 8);
    return { one, transcript, brief, folder };
  });
  const open = all.map(({ one, transcript, brief, folder }): OpenSession => {
    const shared = join(LIBRARY, "sessions", folder);
    const hasRoot = brief?.startsWith(`${shared}/`) ?? false;
    const own = brief && hasRoot ? dirname(brief) : shared;
    const alone = all.filter((other) => other.folder === folder).length === 1;
    const mine = draftsOf(one.sessionId, alone ? shared : own, drafts);
    const draft = mine.toSorted((a, b) => b.made - a.made)[0];
    const looks = hasRoot && !draft;
    const newestIn = (root: string) => {
      roots.add(root);
      return newestPicture(root, changed);
    };
    const made = looks ? newestIn(own) : null;
    const planned = made
      ? undefined
      : plan.find(
          (row) => row.picture && brief === join(LIBRARY, row.brief ?? ""),
        )?.picture;
    const picture =
      made ?? (looks && !planned && alone ? newestIn(shared) : null);
    if (picture) pictures.set(one.sessionId, picture);
    return {
      id: one.sessionId,
      folder,
      making: titleOf(brief, one.name ?? folder),
      brief: brief?.startsWith(`${LIBRARY}/`)
        ? brief.slice(LIBRARY.length + 1)
        : null,
      started: one.startedAt,
      since: one.statusUpdatedAt ?? one.startedAt,
      ...stateOf(
        one,
        transcript ? lastWordsIn(transcript) : "",
        mine.some(({ judged }) => !judged),
      ),
      picture: draft
        ? {
            url: draft.url,
            film: true,
            file: draft.source.replace(`${LIBRARY}/`, ""),
            time: draft.made,
          }
        : planned
          ? {
              url: `${base}dashboard/__dashboard/film?file=${encodeURIComponent(planned)}`,
              film: planned.endsWith(".mp4"),
              file: planned,
              time: 0,
            }
          : picture && {
              url: `${base}dashboard/__dashboard/picture?session=${one.sessionId}&at=${Math.round(picture.time)}`,
              film: picture.film,
              file: picture.file.slice(LIBRARY.length + 1),
              time: picture.time,
            },
    };
  });
  forgetPictures(roots);
  return open.sort(
    (a, b) =>
      Number(b.picture !== null) - Number(a.picture !== null) ||
      b.started - a.started,
  );
}
