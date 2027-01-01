import type { Focus, OpenSession } from "./board";
import { Icon, STATE } from "./Icon";
import { isFocus, sessionName } from "./names";
import { to } from "./places";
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
}: {
  readonly session: OpenSession;
  readonly now: number;
  readonly main?: boolean;
}) {
  return (
    <a
      className="work-one"
      data-main={main || undefined}
      data-state={session.state}
      href={to("session", session.id)}
    >
      <Newest session={session} />
      <b>{sessionName(session)}</b>
      <span className="work-talk" title="Talk to it">
        <Icon name="talk" />
        {main && "Talk"}
      </span>
      <span className="work-state">
        <Icon name={session.state} label={STATE[session.state]} />
        {brief((now - session.since) / 60_000)}
      </span>
    </a>
  );
}

export function Work({
  sessions,
  focus,
  now,
}: {
  readonly sessions: readonly OpenSession[];
  readonly focus: Focus | null;
  readonly now: number;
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
        <Session session={main} now={now} main />
      ) : (
        focus && (
          <a className="work-one" data-main href={to("next")}>
            <b>Focus</b>
          </a>
        )
      )}
      <div className="work-others">
        {others.slice(0, CARDS).map((session) => (
          <Session key={session.id} session={session} now={now} />
        ))}
      </div>
    </section>
  );
}
