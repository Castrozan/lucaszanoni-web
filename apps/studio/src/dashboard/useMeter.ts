import { useEffect, useState } from "react";
import { ROOT } from "./useBoard";

export type Span =
  | "thinking"
  | "commands"
  | "waiting"
  | "summaries"
  | "lucas"
  | "idle";

export interface FilmCost {
  readonly title: string;
  readonly verdict: "good" | "bad" | "mixed" | null;
  readonly work: number;
  readonly lost: number;
  readonly credits: number;
  readonly tokens: { readonly new: number };
  readonly minutes: Partial<Record<Span, number>>;
}

export interface Bill {
  readonly films: readonly FilmCost[];
}

export interface Running {
  readonly what: string;
  readonly kind: string;
  readonly whose: string;
  readonly session: string;
  readonly where: string;
  readonly since: number;
  readonly minutes: number;
  readonly usual: number | null;
  readonly warn: string | null;
}

interface Answers {
  readonly bill: Bill;
  readonly running: readonly Running[];
}

export function useMeter<K extends keyof Answers>(name: K, every: number) {
  const [answer, setAnswer] = useState<Answers[K] | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let open = true;
    const look = async () => {
      if (document.hidden) return;
      try {
        const response = await fetch(`${ROOT}${name}`);
        if (!response.ok) throw new Error(await response.text());
        const next = (await response.json()) as Answers[K];
        if (!open) return;
        setAnswer(next);
        setFailed(false);
      } catch {
        if (open) setFailed(true);
      }
    };
    void look();
    const timer = setInterval(look, every);
    document.addEventListener("visibilitychange", look);
    return () => {
      open = false;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", look);
    };
  }, [name, every]);
  return { answer, failed };
}

const LATEST = 10;

export function wasted(films: readonly FilmCost[]) {
  const share = (some: readonly FilmCost[]) => {
    const work = some.reduce((sum, one) => sum + one.work, 0);
    const lost = some.reduce((sum, one) => sum + one.lost, 0);
    return work ? Math.round((100 * lost) / work) : 0;
  };
  return {
    now: share(films.slice(-LATEST)),
    before: share(films.slice(-2 * LATEST, -LATEST)),
  };
}
