import { useCallback, useEffect, useState } from "react";
import { WRITTEN } from "./outbox";

export type Word = "good" | "bad";
export type Heard = Word | "mixed";

export interface Verdict {
  readonly verdict: Heard;
  readonly note: string;
  readonly time: number;
}

export interface Told {
  readonly understood: number;
  readonly strangers: number;
  readonly words: string;
}

export interface Version {
  readonly n: number;
  readonly url: string;
  readonly what: string;
  readonly why: string;
  readonly judge: string;
  readonly told: Told | null;
  readonly made: string;
  readonly fps: number;
  readonly verdict: Verdict | null;
}

export interface Draft {
  readonly id: string;
  readonly title: string;
  readonly updated: number;
  readonly clip: string | null;
  readonly beside: string | null;
  readonly versions: readonly Version[];
}

const ROOT = `${import.meta.env.BASE_URL}dashboard/__review/`;
const LOOK_AGAIN = 15000;

export async function checked(response: Response): Promise<Response> {
  if (response.ok) return response;
  const { error } = await response.json();
  throw new Error(error);
}

export const newest = (draft: Draft) => draft.versions.at(-1);
export const isWaiting = (draft: Draft) => newest(draft)?.verdict === null;

export function useDrafts() {
  const [drafts, setDrafts] = useState<readonly Draft[] | null>(null);
  const [failure, setFailure] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (document.hidden) return;
    try {
      const found = await checked(await fetch(`${ROOT}drafts`));
      const next = (await found.json()) as Draft[];
      setDrafts((now) =>
        JSON.stringify(now) === JSON.stringify(next) ? now : next,
      );
      setFailure(null);
    } catch (error) {
      setFailure((error as Error).message);
    }
  }, []);

  useEffect(() => {
    void refresh();
    const timer = setInterval(refresh, LOOK_AGAIN);
    addEventListener("focus", refresh);
    addEventListener(WRITTEN, refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(timer);
      removeEventListener("focus", refresh);
      removeEventListener(WRITTEN, refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [refresh]);

  return { drafts, failure };
}
