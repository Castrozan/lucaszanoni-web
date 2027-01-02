import type { Board, Model, Ranking } from "../board";
import { Icon } from "../Icon";
import { judged, LATEST, liking, madeIn, speed, unjudgedOf } from "../measure";
import { bestModels } from "../models";
import { filmKey, slug, to } from "../places";
import { day, lasting } from "../time";
import { Missing } from "./Missing";
import { Page } from "./Page";
import { Choose, Say } from "./Say";
import { Films } from "./Verdict";

const COUNT = new Intl.NumberFormat("en-GB");

const byTitle = (board: Board, titles: readonly string[]) =>
  titles.flatMap(
    (title) => board.films.find((one) => one.title === title) ?? [],
  );

const before = (value: number | null | undefined, unit: string) =>
  value == null ? "" : `, ${value}${unit} before`;

export function LikedPage({ board }: { readonly board: Board }) {
  const heard = judged(board.films);
  const liked = liking(heard);
  const open = unjudgedOf(board.films);
  return (
    <Page
      title={`You liked ${liked?.now ?? 0}%${before(liked?.before, "%")}`}
      act={
        <Say
          label="What makes a film good?"
          given={{ kind: "words", about: "liked", name: "What you like" }}
          choices={board.choices}
        />
      }
    >
      {open.length > 0 && (
        <section>
          <h2>Not judged yet</h2>
          <Films films={open} />
        </section>
      )}
      <section>
        <h2>Your last {LATEST}</h2>
        <Films
          films={byTitle(
            board,
            heard
              .slice(-LATEST)
              .reverse()
              .map((one) => one.title),
          )}
        />
      </section>
    </Page>
  );
}

export function SpeedPage({ board }: { readonly board: Board }) {
  const made = madeIn(board.films)
    .slice(-2 * LATEST)
    .reverse();
  const fast = speed(madeIn(board.films));
  const longest = Math.max(1, ...made.map((one) => one.minutes));
  return (
    <Page
      title={`A draft takes ${fast?.now ?? "?"} min${before(fast?.before, "")}`}
      act={
        <Say
          label="Too slow, or worth it?"
          given={{ kind: "words", about: "speed", name: "Draft time" }}
          choices={board.choices}
        />
      }
    >
      <ul className="sheet-rows">
        {byTitle(
          board,
          made.map((one) => one.title),
        ).map((film, index) => (
          <li key={film.title}>
            <a className="sheet-row" href={to("film", filmKey(film))}>
              <b>{film.title}</b>
              <i
                className="sheet-length"
                style={{
                  width: `${(40 * made[index]!.minutes) / longest}%`,
                }}
              />
              <span>{lasting(made[index]!.minutes)}</span>
            </a>
          </li>
        ))}
      </ul>
    </Page>
  );
}

const Have = ({ model }: { readonly model: Model }) => (
  <span className="sheet-tag" data-have={model.have || undefined}>
    {model.have ? "We have it" : "Not ours"}
  </span>
);

const TOOLS: readonly (readonly [Ranking["kind"], string])[] = [
  ["asset", "Make a part of a film"],
  ["sound", "Make a sound"],
  ["mend", "Mend"],
  ["check", "Check"],
  ["find", "Find"],
  ["show", "Show"],
  ["run", "Run"],
];

export function ModelsPage({ board }: { readonly board: Board }) {
  return (
    <Page
      title="Best models and tools"
      act={
        <Say
          label="A model or tool we should try?"
          given={{ kind: "words", about: "models", name: "Best models" }}
          choices={board.choices}
        />
      }
    >
      <ul className="sheet-rows">
        {bestModels(board.models).map((model) => (
          <li key={model.job}>
            <a className="sheet-row" href={to("model", slug(model.job))}>
              <b>{model.job}</b>
              <span>{model.name}</span>
              <Have model={model} />
            </a>
          </li>
        ))}
      </ul>
      {TOOLS.map(([kind, title]) => {
        const rows = board.ranking.filter(
          (row) => row.kind === kind && row.ways[0],
        );
        return (
          rows.length > 0 && (
            <section key={kind}>
              <h2>{title}</h2>
              <ul className="sheet-rows">
                {rows.map((row) => (
                  <li key={row.id}>
                    <a className="sheet-row" href={to("type", row.id)}>
                      <b>{row.name}</b>
                      <span>{row.ways[0]!.name}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )
        );
      })}
    </Page>
  );
}

export function ModelPage({
  board,
  id,
}: {
  readonly board: Board;
  readonly id: string;
}) {
  const models = board.models
    .filter((one) => slug(one.job) === id)
    .sort((a, b) => a.rank - b.rank);
  const job = models[0]?.job;
  if (!job) return <Missing />;
  return (
    <Page
      title={job}
      up={{ name: "Best models and tools", href: to("models") }}
      act={
        <Say
          label="Say what you think"
          given={{ kind: "words", about: `model/${id}`, name: job }}
          choices={board.choices}
        />
      }
    >
      <ul className="sheet-rows">
        {models.map((model) => (
          <li key={model.name}>
            <div className="sheet-row">
              <b>
                {model.rank}. {model.name}
              </b>
              <span>{model.why}</span>
              <Have model={model} />
            </div>
            <p className="sheet-links">
              {model.proof?.[0] && (
                <a href={model.proof[0].url}>
                  Proof <Icon name="next" />
                </a>
              )}
            </p>
            <Choose
              label="Use this model"
              given={{
                kind: "model",
                about: id,
                name: job,
                choice: model.name,
              }}
              choices={board.choices}
            />
          </li>
        ))}
      </ul>
    </Page>
  );
}

export function CreditsPage({ board }: { readonly board: Board }) {
  const { credits } = board;
  if (!credits) return <Missing />;
  return (
    <Page
      title={`${COUNT.format(credits.left)} credits left`}
      act={
        <Say
          label="What should we spend on?"
          given={{ kind: "words", about: "credits", name: "Credits" }}
          choices={board.choices}
        />
      }
    >
      <p className="sheet-links">
        <span>
          {COUNT.format(credits.limit)} more on {day(credits.renews)}
        </span>
        <a href={credits.source}>
          How credits work <Icon name="next" />
        </a>
      </p>
      <section>
        <h2>Plans</h2>
        <p>Nothing here buys anything.</p>
        <ul className="sheet-rows">
          {board.subscriptions
            .filter((plan) => plan.have || plan.advice !== "Skip")
            .map((plan) => (
              <li key={plan.name}>
                <div className="sheet-row">
                  <b>{plan.name}</b>
                  <span>{plan.gives}</span>
                  <span
                    className="sheet-tag"
                    data-have={plan.have || undefined}
                  >
                    {plan.have && "We have it, "}
                    {plan.month_usd !== null && `$${plan.month_usd} a month`}
                  </span>
                </div>
                {plan.proof?.[0] && (
                  <p className="sheet-links">
                    <a href={plan.proof[0].url}>
                      Price <Icon name="next" />
                    </a>
                  </p>
                )}
                {!plan.have && (
                  <Choose
                    label="I want this"
                    given={{
                      kind: "plan",
                      about: "plan",
                      name: "Plans",
                      choice: plan.name,
                    }}
                    choices={board.choices}
                  />
                )}
              </li>
            ))}
        </ul>
      </section>
    </Page>
  );
}
