import { useEffect } from "react";

const isField = (target: EventTarget | null) =>
  target instanceof HTMLElement && target.matches("input, textarea");

export function useSpokenWords(add: (words: string) => void) {
  useEffect(() => {
    const paste = (event: ClipboardEvent) => {
      const words = event.clipboardData?.getData("text/plain").trim();
      if (!words || isField(event.target)) return;
      event.preventDefault();
      add(words);
    };
    document.addEventListener("paste", paste);
    return () => document.removeEventListener("paste", paste);
  }, [add]);
}
