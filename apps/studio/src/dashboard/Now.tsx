import type { OpenSession } from "./board";
import { clock, lasting } from "./time";
import { sourceAt } from "./useBoard";

const MANY = 5;
const STATE: Record<OpenSession["state"], string> = {
  working: "Working",
  you: "Waiting for you",
  job: "Waiting for its own job",
  stopped: "Finished its turn",
};

function stateFor({ state, since }: OpenSession, now: number): string {
  const long = lasting((now - since) / 60_000);
  return state === "stopped"
    ? `${STATE.stopped} ${long} ago`
    : `${STATE[state]} for ${long}`;
}

function Newest({ session }: { readonly session: OpenSession }) {
  const { picture } = session;
  if (!picture) return null;
  return (
    <figure className="now-picture">
      {picture.film ? (
        <video
          src={`${picture.url}#t=1`}
          preload="metadata"
          muted
          playsInline
          tabIndex={-1}
        />
      ) : (
        <img src={picture.url} alt="" />
      )}
      <figcaption>Newest, {clock(picture.time)}</figcaption>
    </figure>
  );
}

export function Now({
  sessions,
  now,
}: {
  readonly sessions: readonly OpenSession[];
  readonly now: number;
}) {
  return (
    <section className="board-now">
      <h2>Right now</h2>
      {sessions.length === 0 && <p>No film session is open.</p>}
      <ul data-many={sessions.length > MANY || undefined}>
        {sessions.map((session) => (
          <li key={session.id} data-picture={session.picture ? "" : undefined}>
            <Newest session={session} />
            <div>
              <h3 title={session.making}>
                {session.brief ? (
                  <a href={sourceAt(session.brief)} target="_blank">
                    {session.making}
                  </a>
                ) : (
                  session.making
                )}
              </h3>
              <p className="now-state" data-state={session.state}>
                {stateFor(session, now)}
                <span>, open since {clock(session.started)}</span>
              </p>
              {session.words && <p className="now-words">{session.words}</p>}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
