import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

interface Listed {
  readonly key: string;
  readonly file: string;
  readonly poster: string;
  readonly ratio: number;
  readonly seconds: number;
  readonly group: "films" | "comparisons" | "references";
  readonly name: string;
  readonly text: string;
  readonly seen?: string;
  readonly said?: string;
  readonly date?: string;
  readonly source?: string;
}

const DATA = /<script type="application\/json" id="data">([\s\S]*?)<\/script>/;

export function clipShelf(library: string) {
  const index = join(library, "index.html");
  let read = 0;
  let items = new Map<string, Listed>();

  function listed(): Map<string, Listed> {
    const changed = statSync(index).mtimeMs;
    if (changed === read) return items;
    const found = DATA.exec(readFileSync(index, "utf8"))?.[1];
    if (!found) throw new Error(`${index} holds no list of clips`);
    const { items: all } = JSON.parse(found) as { items: Listed[] };
    items = new Map(
      all
        .filter((one) => existsSync(join(library, one.file)))
        .map((one) => [one.key, one]),
    );
    read = changed;
    return items;
  }

  return {
    list: () =>
      [...listed().values()].map(
        ({ key, name, text, seen, said, group, ratio, date, source }) => ({
          key,
          name,
          text,
          seen,
          said,
          group,
          ratio,
          date,
          source,
        }),
      ),
    file(kind: "film" | "poster", key: string): string | null {
      const one = listed().get(key);
      if (!one) return null;
      return join(library, kind === "film" ? one.file : one.poster);
    },
  };
}
