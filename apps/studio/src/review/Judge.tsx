import { Button } from "@platform/design-system";
import { useEffect, useRef, useState, type RefObject } from "react";
import { sendVerdict, type Draft, type Version, type Word } from "./drafts";

const NAME = { good: "Good", bad: "Bad" } as const;

const isField = (target: EventTarget | null) =>
  target instanceof HTMLElement && target.matches("input, textarea");

function useSpokenWords(add: (words: string) => void) {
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

export function Judge({
  draft,
  version,
  timeRef,
}: {
  readonly draft: Draft;
  readonly version: Version;
  readonly timeRef: RefObject<number>;
}) {
  const [saved, setSaved] = useState(version.verdict);
  const [note, setNote] = useState(version.verdict?.note ?? "");
  const [busy, setBusy] = useState<Word | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const sending = useRef(false);
  const words = note.trim();
  const pressed =
    saved && saved.verdict !== "mixed" ? saved.verdict : undefined;
  const unsaved = saved !== null && saved.note !== words;

  useSpokenWords((more) => setNote((now) => `${now} ${more}`.trim()));

  async function send(verdict: Word) {
    if (sending.current) return;
    if (saved?.verdict === verdict && !unsaved) return;
    sending.current = true;
    setBusy(verdict);
    const time = timeRef.current;
    try {
      await sendVerdict({
        draft: draft.id,
        version: version.n,
        verdict,
        note: words,
        time,
      });
      setSaved({ verdict, note: words, time });
      setFailure(null);
    } catch (error) {
      setFailure((error as Error).message);
    } finally {
      sending.current = false;
      setBusy(null);
    }
  }

  function label(verdict: Word) {
    if (busy === verdict) return "Saving";
    return saved?.verdict === verdict
      ? `${NAME[verdict]}, saved`
      : NAME[verdict];
  }

  return (
    <section className="judge" aria-label="Your verdict">
      <div className="judge-words" data-given={pressed}>
        {(["good", "bad"] as const).map((verdict) => (
          <Button
            variant="ghost"
            key={verdict}
            type="button"
            className="judge-word"
            data-word={verdict}
            data-testid={`verdict-${verdict}`}
            data-saved={saved?.verdict === verdict}
            aria-pressed={saved?.verdict === verdict}
            onKeyDown={(event) => {
              if (event.repeat) event.preventDefault();
            }}
            onClick={() => send(verdict)}
          >
            {saved?.verdict === verdict && busy === null && (
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="m5 12.5 4.5 4.5L19 7.5" />
              </svg>
            )}
            {label(verdict)}
          </Button>
        ))}
      </div>
      <div className="judge-note">
        <textarea
          aria-label="Your words"
          rows={2}
          value={note}
          placeholder="Dictate any time. Your words land here."
          onChange={(event) => setNote(event.target.value)}
        />
        {unsaved && pressed && (
          <Button
            type="button"
            variant="terminal"
            size="lg"
            disabled={busy !== null}
            onClick={() => send(pressed)}
          >
            Save these words
          </Button>
        )}
      </div>
      <p className="judge-failure" role="alert">
        {failure && `Not saved: ${failure}. Press again.`}
      </p>
    </section>
  );
}
