import { useCallback, useEffect, useState } from "react";

export type Word = "good" | "bad";
export type Heard = Word | "mixed";

export interface Verdict {
  readonly verdict: Heard;
  readonly note: string;
  readonly time: number;
}

export interface Version {
  readonly n: number;
  readonly url: string;
  readonly note: string;
  readonly made: string;
  readonly fps: number;
  readonly verdict: Verdict | null;
}

export interface Draft {
  readonly id: string;
  readonly title: string;
  readonly updated: number;
  readonly clip: string | null;
  readonly versions: readonly Version[];
}

const ROOT = `${import.meta.env.BASE_URL}__review/`;
const JUDGED = "studio-judged";
const LOOK_AGAIN = 15000;

export async function checked(response: Response): Promise<Response> {
  if (response.ok) return response;
  const { error } = await response.json();
  throw new Error(error);
}

export async function sendVerdict(body: {
  readonly draft: string;
  readonly version: number;
  readonly verdict: Word;
  readonly note: string;
  readonly time: number;
}): Promise<void> {
  await checked(
    await fetch(`${ROOT}verdict`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
  );
  dispatchEvent(new Event(JUDGED));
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
    addEventListener(JUDGED, refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(timer);
      removeEventListener("focus", refresh);
      removeEventListener(JUDGED, refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [refresh]);

  return { drafts, failure };
}
