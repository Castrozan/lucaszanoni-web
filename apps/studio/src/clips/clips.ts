import { useEffect, useState } from "react";
import { checked } from "../review/drafts";

export interface Clip {
  readonly key: string;
  readonly name: string;
  readonly text: string;
  readonly seen?: string;
  readonly said?: string;
  readonly group: "films" | "comparisons" | "references";
  readonly ratio: number;
  readonly date?: string;
  readonly source?: string;
}

const ROOT = `${import.meta.env.BASE_URL}dashboard/__review/`;
let known: readonly Clip[] | null = null;

const plain = (html = "") =>
  new DOMParser().parseFromString(html, "text/html").body.textContent ?? "";

async function load(): Promise<readonly Clip[]> {
  const found = await checked(await fetch(`${ROOT}clips`));
  return ((await found.json()) as Clip[]).map((clip) => ({
    ...clip,
    ratio: Number(clip.ratio) || 16 / 9,
    said: plain(clip.said),
  }));
}

export function useClips() {
  const [clips, setClips] = useState(known);
  const [failure, setFailure] = useState<string | null>(null);
  useEffect(() => {
    load().then(
      (found) => {
        known = found;
        setClips(found);
      },
      (error: Error) => setFailure(error.message),
    );
  }, []);
  return { clips, failure };
}

export const mediaOf = (kind: "film" | "poster", key: string) =>
  `${ROOT}${kind}?key=${encodeURIComponent(key)}`;

export const pageOf = (key: string) =>
  `${import.meta.env.BASE_URL}dashboard/clip?key=${encodeURIComponent(key)}`;
