import { useEffect } from "react";

const PAGE = `${import.meta.env.BASE_URL}dashboard`;
const AGAIN = 60_000;
const TYPING = "input, textarea, [contenteditable]";

async function renew(): Promise<void> {
  if (document.hidden || document.activeElement?.matches(TYPING)) return;
  const answer = await fetch(PAGE, { redirect: "manual" }).catch(() => null);
  if (answer?.type === "opaqueredirect" || answer?.status === 401)
    location.reload();
}

export function useLogin(): void {
  useEffect(() => {
    if (import.meta.env.DEV) return;
    const again = setInterval(renew, AGAIN);
    document.addEventListener("visibilitychange", renew);
    return () => {
      clearInterval(again);
      document.removeEventListener("visibilitychange", renew);
    };
  }, []);
}
