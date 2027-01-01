import type { State } from "./useWriting";

export function Words({
  label,
  words,
  state,
  failure,
  change,
}: {
  readonly label: string;
  readonly words: string;
  readonly state: State;
  readonly failure: string | null;
  readonly change: (words: string) => void;
}) {
  return (
    <div className="words" data-state={state}>
      <textarea
        aria-label={label}
        rows={4}
        value={words}
        placeholder="Dictate or type"
        onChange={(event) => change(event.target.value)}
      />
      <p role="status">
        {failure
          ? `Not saved yet: ${failure}`
          : state === "saved"
            ? "Saved"
            : ""}
      </p>
    </div>
  );
}
