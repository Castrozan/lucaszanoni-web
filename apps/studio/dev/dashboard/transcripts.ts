import {
  closeSync,
  createReadStream,
  existsSync,
  fstatSync,
  openSync,
  readSync,
  readdirSync,
} from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { createInterface } from "node:readline";

const PROJECTS = join(homedir(), ".claude/projects");
const HEAD = 400_000;
const TAIL = 1_500_000;
const REFERENCE = /^([0-9a-f]{8}) (\S+)/;

interface Entry {
  readonly type?: string;
  readonly timestamp?: string;
  readonly isMeta?: boolean;
  readonly content?: string;
  readonly attachment?: {
    prompt?: string | readonly { type: string; text?: string }[];
  };
  readonly message?: {
    readonly content: string | readonly { type: string; text?: string }[];
  };
}

function piece(path: string, size: number, fromEnd: boolean): string[] {
  const file = openSync(path, "r");
  try {
    const length = fstatSync(file).size;
    const wanted = Math.min(size, length);
    const buffer = Buffer.alloc(wanted);
    readSync(file, buffer, 0, wanted, fromEnd ? length - wanted : 0);
    return buffer.toString("utf8").split("\n");
  } finally {
    closeSync(file);
  }
}

function entryOf(line: string): Entry | null {
  try {
    return JSON.parse(line) as Entry;
  } catch {
    return null;
  }
}

function spokenIn(entry: Entry): string {
  const content =
    entry.message?.content ?? entry.attachment?.prompt ?? entry.content ?? "";
  if (typeof content === "string") return content;
  return content
    .filter((part) => part.type === "text")
    .map((part) => part.text)
    .join("\n");
}

const transcriptAt = (project: string, id: string) =>
  join(PROJECTS, project, `${id}.jsonl`);

export function transcriptOf(cwd: string, id: string): string | null {
  const usual = transcriptAt(cwd.replace(/[^a-zA-Z0-9]/g, "-"), id);
  return existsSync(usual) ? usual : null;
}

const briefs = new Map<string, string>();

export function briefOf(path: string): string | null {
  const known = briefs.get(path);
  if (known) return known;
  for (const line of piece(path, HEAD, false)) {
    const entry = entryOf(line);
    if (entry?.type !== "user" || entry.isMeta) continue;
    const brief = /Read (\/\S+\.md)/.exec(spokenIn(entry))?.[1];
    if (!brief) continue;
    briefs.set(path, brief);
    return brief;
  }
  return null;
}

export function lastWordsIn(path: string): string {
  for (const line of piece(path, TAIL, true).reverse()) {
    const entry = entryOf(line);
    if (entry?.type !== "assistant") continue;
    const words = spokenIn(entry).trim();
    if (words) return words;
  }
  return "";
}

export async function quoted(reference: string): Promise<string | null> {
  const [, start, time] = REFERENCE.exec(reference) ?? [];
  if (!start || !time) return null;
  const moment = time.replace(/(\.\d+)?Z?$/, "");
  for (const project of readdirSync(PROJECTS)) {
    const name = readdirSync(join(PROJECTS, project)).find(
      (file) => file.startsWith(start) && file.endsWith(".jsonl"),
    );
    if (!name) continue;
    const lines = createInterface({
      input: createReadStream(join(PROJECTS, project, name)),
    });
    let command: string | null = null;
    for await (const line of lines) {
      if (!line.includes(moment)) continue;
      const entry = entryOf(line);
      if (!entry?.timestamp?.startsWith(moment)) continue;
      const heading = `${entry.timestamp}\n${name}\n\n`;
      const words = spokenIn(entry).trim();
      if (words) return `${heading}${words}\n`;
      if (entry.type === "assistant")
        command ??= `${heading}${JSON.stringify(entry.message?.content, null, 2)}\n`;
    }
    if (command) return command;
  }
  return null;
}
