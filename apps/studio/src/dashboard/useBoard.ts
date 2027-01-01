import { useEffect, useState } from "react";
import type { Board } from "./board";

const ROOT = `${import.meta.env.BASE_URL}__dashboard/`;

export const filmAt = (file: string) =>
  `${ROOT}film?file=${encodeURIComponent(file)}`;

export const sourceAt = (file: string) =>
  `${ROOT}source?file=${encodeURIComponent(file)}`;

export function proofOf(from: string): string {
  if (/^[0-9a-f]{8} /.test(from))
    return `${ROOT}words?from=${encodeURIComponent(from)}`;
  return sourceAt(
    from.startsWith("sessions/")
      ? from.split(" ")[0]!
      : "sessions/dashboard/films-made.json",
  );
}

export function useBoard() {
  const [board, setBoard] = useState<Board | null>(null);
  const [live, setLive] = useState(true);

  useEffect(() => {
    let stream: EventSource | null = null;
    const close = () => {
      stream?.close();
      stream = null;
    };
    const follow = () => {
      if (document.hidden) return close();
      if (stream && stream.readyState !== EventSource.CLOSED) return;
      stream = new EventSource(`${ROOT}events`);
      stream.onmessage = (event) => {
        setBoard(JSON.parse(event.data) as Board);
        setLive(true);
      };
      stream.onerror = () => setLive(false);
    };
    follow();
    const again = setInterval(follow, 5000);
    document.addEventListener("visibilitychange", follow);
    return () => {
      close();
      clearInterval(again);
      document.removeEventListener("visibilitychange", follow);
    };
  }, []);

  return { board, live };
}

export function useNow(): number {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => {
      if (!document.hidden) setNow(Date.now());
    }, 30_000);
    return () => clearInterval(timer);
  }, []);
  return now;
}
