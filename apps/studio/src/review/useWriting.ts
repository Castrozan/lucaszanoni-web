import { useEffect, useRef, useState } from "react";
import { unsent, write, WRITTEN, type Body, type Written } from "./outbox";

export type State = "still" | "saving" | "saved";

export function useWriting<T extends Body>(name: string, first: T) {
  const [now, setNow] = useState<T>(() => ({
    ...first,
    ...(unsent(name) as T | null),
  }));
  const [state, setState] = useState<State>("still");
  const [failure, setFailure] = useState<string | null>(null);
  const latest = useRef(now);
  const touched = useRef(false);

  useEffect(() => {
    const heard = (event: Event) => {
      const { detail } = event as CustomEvent<Written>;
      if (detail.name !== name) return;
      setFailure(detail.failure);
      if (!detail.failure) setState("saved");
    };
    const hide = () => {
      if (touched.current) write(name, latest.current, "now");
    };
    const leave = () => {
      if (!touched.current) return;
      touched.current = false;
      write(name, latest.current, "done");
    };
    addEventListener(WRITTEN, heard);
    addEventListener("pagehide", hide);
    return () => {
      removeEventListener(WRITTEN, heard);
      removeEventListener("pagehide", hide);
      leave();
    };
  }, [name]);

  function change(part: Partial<T>, when: "pause" | "now") {
    latest.current = { ...latest.current, ...part };
    touched.current = true;
    setNow(latest.current);
    setState("saving");
    write(name, latest.current, when);
  }

  return {
    now,
    state,
    failure,
    change,
    add: (more: string) =>
      change(
        { words: `${latest.current.words} ${more}`.trim() } as Partial<T>,
        "pause",
      ),
  };
}
