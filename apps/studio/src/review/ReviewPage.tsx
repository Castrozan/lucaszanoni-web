import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type RefObject,
} from "react";
import { Header } from "../Header";
import { loadDrafts, sendVerdict, type Draft, type Version } from "./drafts";
import { Player } from "./Player";

const BUTTON =
  "min-h-11 cursor-pointer border border-border bg-transparent px-3 font-mono text-[13px] text-foreground transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-primary";
const WORD = { good: "Good", bad: "Bad" } as const;
const TEXT = {
  good: "text-status-positive",
  bad: "text-status-negative",
} as const;

function seconds(time: number): string {
  return `${time.toFixed(1)} s`;
}

function useDrafts() {
  const [drafts, setDrafts] = useState<readonly Draft[] | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const refresh = useCallback(async () => {
    try {
      setDrafts(await loadDrafts());
      setFailure(null);
    } catch (error) {
      setFailure((error as Error).message);
    }
  }, []);
  useEffect(() => {
    void refresh();
    window.addEventListener("focus", refresh);
    return () => window.removeEventListener("focus", refresh);
  }, [refresh]);
  return { drafts, failure, refresh };
}

function useChoice(drafts: readonly Draft[] | null) {
  const asked = new URLSearchParams(location.search);
  const [draftId, setDraftId] = useState(asked.get("draft"));
  const [versionN, setVersionN] = useState(Number(asked.get("v")) || null);
  const draft = drafts?.find((one) => one.id === draftId) ?? drafts?.[0];
  const version =
    draft?.versions.find((one) => one.n === versionN) ?? draft?.versions.at(-1);
  useEffect(() => {
    if (!draft || !version) return;
    const next = new URLSearchParams({ draft: draft.id, v: `${version.n}` });
    history.replaceState(null, "", `?${next}`);
  }, [draft, version]);
  const pickDraft = (id: string) => {
    setDraftId(id);
    setVersionN(null);
  };
  return { draft, version, pickDraft, pickVersion: setVersionN };
}

function Picker({
  drafts,
  current,
  onPick,
}: {
  readonly drafts: readonly Draft[];
  readonly current: Draft;
  readonly onPick: (id: string) => void;
}) {
  if (drafts.length < 2) return null;
  return (
    <nav aria-label="Drafts" className="mb-4 flex flex-wrap gap-2">
      {drafts.map((one) => (
        <button
          key={one.id}
          type="button"
          onClick={() => onPick(one.id)}
          className={`${BUTTON} ${one.id === current.id ? "border-primary text-primary" : ""}`}
        >
          {one.title}
        </button>
      ))}
    </nav>
  );
}

function Versions({
  draft,
  current,
  onPick,
}: {
  readonly draft: Draft;
  readonly current: Version;
  readonly onPick: (n: number) => void;
}) {
  return (
    <nav aria-label="Versions" className="mb-3 flex flex-wrap gap-2">
      {draft.versions.map((one) => (
        <button
          key={one.n}
          type="button"
          onClick={() => onPick(one.n)}
          className={`${BUTTON} ${one.n === current.n ? "border-primary text-primary" : ""}`}
        >
          Version {one.n}
          {one.verdict && (
            <span
              className={`ml-2 border-l border-border pl-2 ${TEXT[one.verdict.verdict]}`}
            >
              {WORD[one.verdict.verdict]}
            </span>
          )}
        </button>
      ))}
    </nav>
  );
}

function Given({ version }: { readonly version: Version }) {
  const given = version.verdict;
  if (!given) return null;
  return (
    <p
      data-testid="given"
      className={`m-0 mb-4 border-l-2 border-current pl-3 text-[15px] leading-[1.7] ${TEXT[given.verdict]}`}
    >
      Version {version.n}: {WORD[given.verdict]} at {seconds(given.time)}
      {given.note && <span className="text-foreground">. {given.note}</span>}
    </p>
  );
}

function Verdicts({
  draft,
  version,
  timeRef,
  onSent,
}: {
  readonly draft: Draft;
  readonly version: Version;
  readonly timeRef: RefObject<number>;
  readonly onSent: () => Promise<void>;
}) {
  const [note, setNote] = useState(version.verdict?.note ?? "");
  const [failure, setFailure] = useState<string | null>(null);
  const [busy, setBusy] = useState<"good" | "bad" | null>(null);
  const sending = useRef(false);
  const saved = version.verdict;
  const isSaved = (verdict: "good" | "bad") =>
    saved?.verdict === verdict && saved.note === note.trim();
  const send = async (verdict: "good" | "bad") => {
    if (sending.current || isSaved(verdict)) return;
    sending.current = true;
    setBusy(verdict);
    try {
      await sendVerdict({
        draft: draft.id,
        version: version.n,
        verdict,
        note,
        time: timeRef.current,
      });
      setFailure(null);
      await onSent();
    } catch (error) {
      setFailure((error as Error).message);
    } finally {
      sending.current = false;
      setBusy(null);
    }
  };
  const big =
    "min-h-16 flex-1 cursor-pointer border-2 font-grotesk text-[24px] font-bold transition-colors focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-default";
  const look = {
    good: {
      idle: "bg-transparent border-status-positive text-status-positive hover:bg-status-positive hover:text-background",
      done: "bg-status-positive border-status-positive text-background",
    },
    bad: {
      idle: "bg-transparent border-status-negative text-status-negative hover:bg-status-negative hover:text-background",
      done: "bg-status-negative border-status-negative text-background",
    },
  } as const;
  const choose = (verdict: "good" | "bad") => {
    const done = isSaved(verdict);
    return (
      <button
        type="button"
        data-testid={`verdict-${verdict}`}
        data-saved={done}
        aria-pressed={done}
        aria-disabled={done || busy !== null}
        onKeyDown={(event) => {
          if (event.repeat) event.preventDefault();
        }}
        onClick={() => send(verdict)}
        className={`${big} ${look[verdict][done ? "done" : "idle"]}`}
      >
        {busy === verdict
          ? "Saving..."
          : done
            ? `\u2713 ${WORD[verdict]}, saved`
            : WORD[verdict]}
      </button>
    );
  };
  return (
    <section aria-label="Verdict" className="max-w-[760px]">
      <div className="flex gap-3">
        {choose("good")}
        {choose("bad")}
      </div>
      <textarea
        aria-label="Note"
        value={note}
        onChange={(event) => setNote(event.target.value)}
        placeholder="What is wrong or right, at this moment of the film"
        rows={3}
        className="mt-3 block w-full border border-border bg-surface p-3 font-grotesk text-[15px] leading-[1.6] text-foreground placeholder:text-text-faint focus-visible:outline-2 focus-visible:outline-primary"
      />
      {failure && (
        <p role="alert" className="m-0 mt-2 text-[14px] text-status-negative">
          Not saved: {failure}
        </p>
      )}
    </section>
  );
}

export default function ReviewPage() {
  const { drafts, failure, refresh } = useDrafts();
  const { draft, version, pickDraft, pickVersion } = useChoice(drafts);
  const timeRef = useRef(0);

  useEffect(() => {
    if (!draft) return;
    const press = (event: KeyboardEvent) => {
      const typing = event.target instanceof HTMLTextAreaElement;
      const at = draft.versions.findIndex((one) => one.n === version?.n);
      const next = { "[": at - 1, "]": at + 1 }[event.key];
      const chosen = next === undefined ? undefined : draft.versions[next];
      if (typing || !chosen) return;
      pickVersion(chosen.n);
    };
    window.addEventListener("keydown", press);
    return () => window.removeEventListener("keydown", press);
  }, [draft, version, pickVersion]);

  return (
    <>
      <Header here="review" />
      <main className="mx-auto max-w-[1400px] px-4 pb-16 md:px-8">
        {failure && (
          <p role="alert" className="text-[15px] text-status-negative">
            The review server said: {failure}
          </p>
        )}
        {drafts && !draft && (
          <p className="text-[15px] text-muted-foreground">
            No drafts to review.
          </p>
        )}
        {drafts && draft && version && (
          <>
            <Picker drafts={drafts} current={draft} onPick={pickDraft} />
            <h1 className="m-0 mb-3 font-grotesk text-[28px] font-bold tracking-[-0.5px]">
              {draft.title}
            </h1>
            <Versions draft={draft} current={version} onPick={pickVersion} />
            <Player
              key={draft.id}
              src={version.url}
              clip={draft.clip}
              fps={version.fps}
              timeRef={timeRef}
            />
            {version.note && (
              <p
                data-testid="look"
                className="m-0 mt-4 max-w-[760px] text-[15px] leading-[1.7] text-muted-foreground"
              >
                Look at: <span className="text-foreground">{version.note}</span>
              </p>
            )}
            <div className="mt-6">
              <Given version={version} />
            </div>
            <Verdicts
              key={`${draft.id}/${version.n}`}
              draft={draft}
              version={version}
              timeRef={timeRef}
              onSent={refresh}
            />
          </>
        )}
      </main>
    </>
  );
}
