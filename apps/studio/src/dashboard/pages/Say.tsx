import { useRef, useState } from "react";
import { useSpokenWords } from "../../review/spoken";
import type { Choice } from "../board";
import { choose, type Given } from "../choose";
import { Icon } from "../Icon";
import { clock } from "../time";

const unsent = new Map<string, string>();

function Spoken({ add }: { readonly add: (words: string) => void }) {
  useSpokenWords(add);
  return null;
}

function useSending() {
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const sending = useRef(false);
  async function send(given: Given) {
    if (sending.current) return false;
    sending.current = true;
    setBusy(true);
    try {
      const { told } = await choose(given);
      setFailure(told ? null : "Kept. Nobody is at work to read it now.");
      return true;
    } catch (error) {
      setFailure((error as Error).message);
      return false;
    } finally {
      sending.current = false;
      setBusy(false);
    }
  }
  return { busy, failure, send };
}

export function Say({
  label,
  given,
  choices,
  spoken = true,
}: {
  readonly label: string;
  readonly given: Given;
  readonly choices: readonly Choice[];
  readonly spoken?: boolean;
}) {
  const key = `${given.kind}/${given.about}/${given.name}`;
  const [words, setWords] = useState(unsent.get(key) ?? "");
  const { busy, failure, send } = useSending();
  const write = (next: string) => {
    unsent.set(key, next);
    setWords(next);
  };
  const before = choices.filter(
    (one) =>
      one.kind === given.kind &&
      one.about === given.about &&
      one.name === given.name,
  );
  return (
    <form
      className="sheet-say"
      onSubmit={async (event) => {
        event.preventDefault();
        if (words.trim() && (await send({ ...given, words: words.trim() })))
          write("");
      }}
    >
      {spoken && (
        <Spoken
          add={(more) => write(`${unsent.get(key) ?? ""} ${more}`.trim())}
        />
      )}
      <label>
        <b>{label}</b>
        <textarea
          rows={3}
          value={words}
          placeholder="Dictate or type"
          onChange={(event) => write(event.target.value)}
        />
      </label>
      <button type="submit" disabled={busy || !words.trim()}>
        {busy ? "Sending" : "Send"}
      </button>
      {failure && <p role="alert">{failure}</p>}
      {before.slice(-3).map((one) => (
        <p key={one.time} className="sheet-say-before">
          <Icon name="check" /> {clock(one.time)} {one.words}
        </p>
      ))}
    </form>
  );
}

export function Choose({
  label,
  given,
  choices,
}: {
  readonly label: string;
  readonly given: Given & { readonly choice: string };
  readonly choices: readonly Choice[];
}) {
  const { busy, failure, send } = useSending();
  const last = choices.findLast(
    (one) =>
      one.kind === given.kind &&
      (given.kind === "next" || one.about === given.about),
  );
  const chosen =
    last?.about === given.about && last.choice === given.choice ? last : null;
  return (
    <>
      <button
        type="button"
        className="sheet-choose"
        aria-pressed={chosen !== null}
        disabled={busy || chosen !== null}
        onClick={() => void send(given)}
      >
        {chosen && <Icon name="check" />}
        {chosen ? `Chosen ${clock(chosen.time)}` : busy ? "Sending" : label}
      </button>
      {failure && <p role="alert">{failure}</p>}
    </>
  );
}
