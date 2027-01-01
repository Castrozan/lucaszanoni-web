import type { Board, Planned } from "../board";
import { Icon } from "../Icon";
import { typeName } from "../names";
import { Still } from "../Next";
import { to, toSource } from "../places";
import { allPlanned, makerOf, nextOf } from "../queue";
import { filmAt } from "../useBoard";
import { Missing } from "./Missing";
import { Page } from "./Page";
import { Press, Say } from "./Say";

const given = ({ id, name }: Planned, choice: "first" | "drop" | "back") =>
  ({ kind: "queue", about: id, name, choice }) as const;

function Moves({
  row,
  first,
}: {
  readonly row: Planned;
  readonly first: boolean;
}) {
  if (row.state === "dropped")
    return <Press label="Bring it back" given={given(row, "back")} />;
  return (
    <>
      <Press
        label="Put first"
        given={given(row, "first")}
        done={first && row.state === "next" ? "First" : null}
      />
      <Press label="Drop" given={given(row, "drop")} quiet />
    </>
  );
}

function Rows({
  title,
  rows,
  ordered = false,
}: {
  readonly title: string;
  readonly rows: readonly Planned[];
  readonly ordered?: boolean;
}) {
  if (rows.length === 0) return null;
  return (
    <section>
      <h2>{title}</h2>
      <ol className="sheet-queue">
        {rows.map((row, index) => (
          <li key={row.id}>
            <a href={to("next", row.id)}>
              <span className="queue-picture">
                <Still file={row.picture} />
                {ordered && <b>{index + 1}</b>}
              </span>
              <span className="queue-words">
                <b>{row.name}</b>
                <span>{row.what}</span>
                {row.needs && (
                  <span className="sheet-tag" data-needs>
                    Needs {row.needs}
                  </span>
                )}
              </span>
            </a>
            {row.state !== "making" && (
              <span className="queue-moves">
                <Moves row={row} first={index === 0} />
              </span>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}

export function NextPage({ board }: { readonly board: Board }) {
  const all = allPlanned(board);
  return (
    <Page
      title="What comes next"
      act={
        <Say
          label="Add your own idea"
          given={{ kind: "words", about: "next", name: "What comes next" }}
          choices={board.choices}
        />
      }
    >
      <Rows title="Films" rows={nextOf(board.queue.films)} ordered />
      <Rows title="Our tools" rows={nextOf(board.queue.system)} ordered />
      <Rows
        title="Being made now"
        rows={all.filter(({ state }) => state === "making")}
      />
      <Rows
        title="Dropped"
        rows={all.filter(({ state }) => state === "dropped")}
      />
    </Page>
  );
}

export function PlannedPage({
  board,
  id,
}: {
  readonly board: Board;
  readonly id: string;
}) {
  const row = allPlanned(board).find((one) => one.id === id);
  if (!row) return <Missing />;
  const { films, system } = board.queue;
  const first = [films, system].some((rows) => nextOf(rows)[0]?.id === id);
  const maker = makerOf(board, row);
  const level = board.levels.find((one) => one.id === row.type);
  const canMove = row.state !== "making" && row.state !== "done";
  return (
    <Page
      title={row.name}
      up={{ name: "What comes next", href: to("next") }}
      act={
        <>
          {canMove && <Moves row={row} first={first} />}
          {maker && (
            <a className="sheet-go" href={to("session", maker.id)}>
              See it being made <Icon name="next" />
            </a>
          )}
          <Say
            label="Say something about it"
            given={{
              kind: "words",
              about: `next/${id}`,
              name: row.name,
              ...(maker && { session: maker.id }),
            }}
            choices={board.choices}
          />
        </>
      }
    >
      {row.picture?.endsWith(".mp4") ? (
        <video src={`${filmAt(row.picture)}#t=1`} controls playsInline />
      ) : (
        <Still file={row.picture} />
      )}
      <p>{row.what}</p>
      {row.needs && (
        <p className="sheet-tag" data-needs>
          Needs {row.needs}
        </p>
      )}
      <p className="sheet-links">
        {level && (
          <a href={to("type", level.id)}>
            {typeName(level.id, level.name)} <Icon name="next" />
          </a>
        )}
        {row.brief && (
          <a href={toSource(row.brief)}>
            Its orders <Icon name="next" />
          </a>
        )}
      </p>
    </Page>
  );
}
