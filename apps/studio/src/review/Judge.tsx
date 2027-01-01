import { Button } from "@platform/design-system";
import { useRef, useState } from "react";
import type { Heard, Word } from "./drafts";
import { useSpokenWords } from "./spoken";

const NAME = { good: "Good", bad: "Bad" } as const;

export function Judge({
  given,
  record,
}: {
  readonly given: { readonly verdict: Heard; readonly note: string } | null;
  readonly record: (verdict: Word, note: string) => Promise<unknown>;
}) {
  const [saved, setSaved] = useState(given);
  const [note, setNote] = useState(given?.note ?? "");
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
    try {
      await record(verdict, words);
      setSaved({ verdict, note: words });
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
