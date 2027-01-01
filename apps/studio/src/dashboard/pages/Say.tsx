import { useRef, useState } from "react";
import { useSpokenWords } from "../../review/spoken";
import { useWriting } from "../../review/useWriting";
import { Words } from "../../review/Words";
import type { Choice } from "../board";
import { choose, type Given } from "../choose";
import { Icon } from "../Icon";
import { clock } from "../time";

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
  readonly given: Pick<Given, "about" | "name" | "session"> & {
    readonly kind: "words" | "answer";
  };
  readonly choices: readonly Choice[];
  readonly spoken?: boolean;
}) {
  const mine = choices.filter(
    (one) =>
      one.kind === given.kind &&
      one.about === given.about &&
      one.name === given.name,
  );
  const before = mine.filter((one) => !one.open);
  const { now, state, failure, change, add } = useWriting(
    `${given.kind}/${given.about}/${given.name}`,
    {
      ...given,
      page: location.pathname,
      words: mine.find((one) => one.open)?.words ?? "",
    },
  );
  return (
    <section className="sheet-say">
      {spoken && <Spoken add={add} />}
      <h2>{label}</h2>
      <Words
        label={label}
        words={now.words}
        state={state}
        failure={failure}
        change={(words) => change({ words }, "pause")}
      />
      {before.slice(-3).map((one) => (
        <p key={one.time} className="sheet-say-before">
          <Icon name="check" /> {clock(one.time)} {one.words}
        </p>
      ))}
    </section>
  );
}

export function Press({
  label,
  given,
  done = null,
  quiet = false,
}: {
  readonly label: string;
  readonly given: Given;
  readonly done?: string | null;
  readonly quiet?: boolean;
}) {
  const { busy, failure, send } = useSending();
  return (
    <>
      <button
        type="button"
        className="sheet-choose"
        data-quiet={quiet || undefined}
        aria-pressed={quiet ? undefined : done !== null}
        disabled={busy || done !== null}
        onClick={() => void send(given)}
      >
        {done && <Icon name="check" />}
        {done ?? (busy ? "Sending" : label)}
      </button>
      {failure && <p role="alert">{failure}</p>}
    </>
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
  const last = choices.findLast(
    (one) =>
      one.kind === given.kind &&
      (given.kind === "next" || one.about === given.about),
  );
  const chosen =
    last?.about === given.about && last.choice === given.choice ? last : null;
  return (
    <Press
      label={label}
      given={given}
      done={chosen && `Chosen ${clock(chosen.time)}`}
    />
  );
}
