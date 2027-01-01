import {
  closeSync,
  openSync,
  readSync,
  type Dirent,
  type FSWatcher,
  readdirSync,
  statSync,
  watch,
} from "node:fs";
import { basename, join, relative } from "node:path";

const PICTURE = /\.(png|jpe?g|webp|mp4)$/i;
const NOT_OURS =
  /(^|\/)(node_modules|reference|references|proof|research|clip|\.[^/]+)(\/|$)|(^|\/)(partial|tmp)[-.]/i;
const SMALLEST = 3000;

export interface Picture {
  readonly file: string;
  readonly time: number;
  readonly film: boolean;
}

interface Folder {
  newest: Picture | null;
  readonly watcher: FSWatcher;
}

const folders = new Map<string, Folder>();

function isFinished(file: string): boolean {
  if (!/\.mp4$/i.test(file)) return true;
  const handle = openSync(file, "r");
  try {
    const header = Buffer.alloc(16);
    let at = 0;
    while (readSync(handle, header, 0, 16, at) === 16) {
      if (header.toString("latin1", 4, 8) === "moov") return true;
      const short = header.readUInt32BE(0);
      const size = short === 1 ? Number(header.readBigUInt64BE(8)) : short;
      if (size < 8) return false;
      at += size;
    }
    return false;
  } finally {
    closeSync(handle);
  }
}

function pictureAt(root: string, name: string): Picture | null {
  if (!PICTURE.test(name) || NOT_OURS.test(name)) return null;
  const file = join(root, name);
  const facts = statSync(file, { throwIfNoEntry: false });
  if (!facts?.isFile() || facts.size < SMALLEST || !isFinished(file))
    return null;
  return { file, time: facts.mtimeMs, film: /\.mp4$/i.test(basename(file)) };
}

const newer = (a: Picture | null, b: Picture | null) =>
  !a || (b && b.time > a.time) ? b : a;

function scan(root: string, below = ""): Picture | null {
  let newest: Picture | null = null;
  const entries: Dirent[] = readdirSync(join(root, below), {
    withFileTypes: true,
  });
  for (const entry of entries) {
    const name = join(below, entry.name);
    if (NOT_OURS.test(name)) continue;
    newest = newer(
      newest,
      entry.isDirectory() ? scan(root, name) : pictureAt(root, name),
    );
  }
  return newest;
}

export function newestPicture(
  root: string,
  changed: () => void,
): Picture | null {
  const known = folders.get(root);
  if (known) {
    if (known.newest && !pictureAt(root, relative(root, known.newest.file)))
      known.newest = scan(root);
    return known.newest;
  }
  const watcher = watch(root, { recursive: true }, (_, name) => {
    const found = name ? pictureAt(root, name) : null;
    if (!found) return;
    const folder = folders.get(root);
    if (!folder) return;
    folder.newest = newer(folder.newest, found);
    changed();
  });
  const newest = scan(root);
  folders.set(root, { newest, watcher });
  return newest;
}

export function forgetPictures(keep: ReadonlySet<string> = new Set()): void {
  for (const [root, { watcher }] of folders) {
    if (keep.has(root)) continue;
    watcher.close();
    folders.delete(root);
  }
}
