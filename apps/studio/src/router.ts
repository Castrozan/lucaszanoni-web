import { useSyncExternalStore } from "react";

const MOVED = "studio-moved";
let byClick = false;

export function movedByClick(): boolean {
  return byClick;
}

function subscribe(changed: () => void): () => void {
  addEventListener(MOVED, changed);
  addEventListener("popstate", changed);
  return () => {
    removeEventListener(MOVED, changed);
    removeEventListener("popstate", changed);
  };
}

export function useAddress(): string {
  return useSyncExternalStore(
    subscribe,
    () => location.pathname + location.search + location.hash,
  );
}

function scrollThere(hash: string): void {
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const behavior = calm ? "instant" : "smooth";
  const target = hash && document.getElementById(hash.slice(1));
  if (target) target.scrollIntoView({ behavior });
  else scrollTo({ top: 0, behavior });
}

function keepPlace(): void {
  history.replaceState({ ...history.state, y: scrollY }, "");
}

export function returnToPlace(): void {
  const top: unknown = history.state?.y;
  if (typeof top === "number") scrollTo({ top, behavior: "instant" });
}

function follow(event: MouseEvent): void {
  if (event.defaultPrevented || event.button !== 0) return;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const link = (event.target as Element).closest?.("a");
  if (!link || link.target) return;
  keepPlace();
  if (link.origin !== location.origin) return;
  if (!link.pathname.startsWith(import.meta.env.BASE_URL)) return;
  if (/\.\w+$/.test(link.pathname)) return;
  event.preventDefault();
  byClick = true;
  if (link.href !== location.href) history.pushState(null, "", link.href);
  dispatchEvent(new Event(MOVED));
  requestAnimationFrame(() => scrollThere(link.hash));
}

export function startRouter(): void {
  document.addEventListener("click", follow);
  addEventListener("popstate", () => {
    byClick = false;
    requestAnimationFrame(returnToPlace);
  });
}
