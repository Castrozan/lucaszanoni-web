import type { Focus, OpenSession } from "./board";
import { Icon, STATE } from "./Icon";
import { isFocus, sessionName } from "./names";
import type { Open } from "./opened";
import { brief } from "./time";

const CARDS = 6;
const MAKE_NO_FILM = new Set(["video-main", "video-orchestrator", "dashboard"]);
const ORDER: OpenSession["state"][] = ["you", "working", "job", "stopped"];

export function Newest({ session }: { readonly session: OpenSession }) {
  const { picture } = session;
  if (!picture) return null;
  return picture.film ? (
    <video
      src={`${picture.url}#t=1`}
      preload="metadata"
      muted
      playsInline
      tabIndex={-1}
    />
  ) : (
    <img src={picture.url} alt="" />
  );
}

function Session({
  session,
  now,
  main = false,
  open,
}: {
  readonly session: OpenSession;
  readonly now: number;
  readonly main?: boolean;
  readonly open: Open;
}) {
  return (
    <button
      type="button"
      className="work-one"
      data-main={main || undefined}
      data-state={session.state}
      onClick={() => open({ kind: "session", id: session.id })}
    >
      <Newest session={session} />
      <b>{sessionName(session)}</b>
      <span className="work-state">
        <Icon name={session.state} label={STATE[session.state]} />
        {brief((now - session.since) / 60_000)}
      </span>
    </button>
  );
}

export function Work({
  sessions,
  focus,
  now,
  open,
}: {
  readonly sessions: readonly OpenSession[];
  readonly focus: Focus | null;
  readonly now: number;
  readonly open: Open;
}) {
  const main = sessions.find((one) => isFocus(one, focus?.focus));
  const others = sessions
    .filter((one) => one !== main && !MAKE_NO_FILM.has(one.folder))
    .sort(
      (a, b) =>
        Number(!a.picture) - Number(!b.picture) ||
        ORDER.indexOf(a.state) - ORDER.indexOf(b.state),
    );
  return (
    <section className="board-work" aria-label="Right now">
      {main ? (
        <Session session={main} now={now} main open={open} />
      ) : (
        focus && (
          <button
            type="button"
            className="work-one"
            data-main
            onClick={() => open({ kind: "focus" })}
          >
            <b>Focus</b>
          </button>
        )
      )}
      <div className="work-others">
        {others.slice(0, CARDS).map((session) => (
          <Session key={session.id} session={session} now={now} open={open} />
        ))}
      </div>
    </section>
  );
}
