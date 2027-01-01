import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { Choice } from "../../src/dashboard/board";
import { LIBRARY } from "../reviewPlugin";

export const OPEN = "sessions/dashboard/writing.json";

interface Kept {
  readonly words: string;
  readonly changed: string;
  readonly recorded: boolean;
}

export interface OpenVerdict extends Kept {
  readonly kind: "film" | "draft";
  readonly title: string;
  readonly version: number;
  readonly source: string;
  readonly word: "good" | "bad" | null;
  readonly seconds: number;
}

export interface OpenWords extends Kept {
  readonly kind: "choice";
  readonly given: Pick<Choice, "kind" | "about" | "name" | "session" | "page">;
}

export type Open = OpenVerdict | OpenWords;

export function readOpen(): Record<string, Open> {
  const file = join(LIBRARY, OPEN);
  return existsSync(file)
    ? (JSON.parse(readFileSync(file, "utf8")) as Record<string, Open>)
    : {};
}

export function changeOpen(key: string, open: Open | null): void {
  const file = join(LIBRARY, OPEN);
  const { [key]: _, ...rest } = readOpen();
  const all = open ? { ...rest, [key]: open } : rest;
  if (Object.keys(all).length === 0) rmSync(file, { force: true });
  else writeFileSync(file, `${JSON.stringify(all, null, 2)}\n`);
}

export const openVerdicts = (kind: OpenVerdict["kind"]) =>
  Object.values(readOpen()).flatMap((one) =>
    one.kind === kind && one.word && !one.recorded
      ? [{ ...one, word: one.word }]
      : [],
  );
