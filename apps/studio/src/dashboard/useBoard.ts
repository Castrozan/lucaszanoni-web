import { useEffect, useState } from "react";
import type { Board } from "./board";

export const ROOT = `${import.meta.env.BASE_URL}dashboard/__dashboard/`;

export const filmAt = (file: string) =>
  `${ROOT}film?file=${encodeURIComponent(file)}`;

export const textAt = (query: URLSearchParams) =>
  query.has("from")
    ? `${ROOT}words?from=${encodeURIComponent(query.get("from")!)}`
    : `${ROOT}source?file=${encodeURIComponent(query.get("file") ?? "")}`;

let seen: Board | null = null;

export function useBoard() {
  const [board, setBoard] = useState(seen);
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
        seen = JSON.parse(event.data) as Board;
        setBoard(seen);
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
