import { Button } from "@platform/design-system";
import type { RefObject } from "react";
import type { Heard, Word } from "./drafts";
import { useSpokenWords } from "./spoken";
import { useWriting } from "./useWriting";
import { Words } from "./Words";

const NAME = { good: "Good", bad: "Bad" } as const;

export function Judge({
  title,
  version,
  given,
  seconds,
}: {
  readonly title: string;
  readonly version: number | null;
  readonly given: {
    readonly verdict: Heard | null;
    readonly note: string;
  } | null;
  readonly seconds?: RefObject<number>;
}) {
  const heard = given?.verdict === "mixed" ? null : (given?.verdict ?? null);
  const { now, state, failure, change, add } = useWriting<{
    readonly title: string;
    readonly version: number | null;
    readonly word: Word | null;
    readonly words: string;
    readonly seconds: number;
  }>(`verdict/${title}/${version ?? 0}`, {
    title,
    version,
    word: heard,
    words: given?.note ?? "",
    seconds: 0,
  });

  useSpokenWords(add);

  const press = (word: Word) => {
    if (now.word !== word)
      change({ word, seconds: seconds?.current ?? 0 }, "now");
  };

  return (
    <section className="judge" aria-label="Your verdict">
      <div className="judge-words" data-given={now.word ?? undefined}>
        {(["good", "bad"] as const).map((verdict) => (
          <Button
            variant="ghost"
            key={verdict}
            type="button"
            className="judge-word"
            data-word={verdict}
            data-testid={`verdict-${verdict}`}
            data-saved={now.word === verdict}
            aria-pressed={now.word === verdict}
            onKeyDown={(event) => {
              if (event.repeat) event.preventDefault();
            }}
            onClick={() => press(verdict)}
          >
            {now.word === verdict && (
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="m5 12.5 4.5 4.5L19 7.5" />
              </svg>
            )}
            {NAME[verdict]}
          </Button>
        ))}
      </div>
      <Words
        label="Your words"
        words={now.words}
        state={state}
        failure={failure}
        change={(words) => change({ words }, "pause")}
      />
    </section>
  );
}
