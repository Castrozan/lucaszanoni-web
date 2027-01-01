import type { Board, Model, Proof, Subscription, Way } from "./board";
import { day } from "./time";
import { sourceAt } from "./useBoard";

const byRank = (a: { rank: number }, b: { rank: number }) => a.rank - b.rank;

function Owned({
  have,
  free = false,
}: {
  readonly have: boolean;
  readonly free?: boolean;
}) {
  return (
    <span className="option-owned" data-have={have || undefined}>
      {have
        ? free
          ? "Have it, free"
          : "Have it"
        : free
          ? "Free, not set up"
          : "Would have to buy"}
    </span>
  );
}

function Checked({
  proof = [],
  checked,
  file,
}: {
  readonly proof?: readonly Proof[];
  readonly checked: string;
  readonly file: string;
}) {
  return (
    <p className="option-proof">
      <a href={sourceAt(file)} target="_blank">
        Checked {day(checked)}
      </a>
      {proof
        .filter((one) => one.url.startsWith("https://"))
        .map((one) => (
          <a key={one.url} href={one.url} target="_blank" rel="noreferrer">
            {one.what}
          </a>
        ))}
    </p>
  );
}

function tried({ tried: result }: Model): string {
  if (!result || result.result === "not tried") return "We have not tried it.";
  return result.words
    ? `You said: “${result.words}”`
    : `Tried: ${result.result}.`;
}

function Choice({ model }: { readonly model: Model }) {
  return (
    <div className="model" data-have={model.have || undefined}>
      <h4>
        {model.rank}. {model.name}
      </h4>
      <Owned have={model.have} free={model.free} />
      <p>{model.why}</p>
      <p>{tried(model)}</p>
      <ul>
        {(model.where ?? []).map((one) => (
          <li key={`${one.service} ${one.price}`}>
            {one.service}: {one.price}
          </li>
        ))}
      </ul>
      <Checked {...model} />
    </div>
  );
}

function Job({
  job,
  models,
}: {
  readonly job: string;
  readonly models: readonly Model[];
}) {
  const best = models[0]!;
  const ours = models.find((one) => one.have);
  return (
    <li>
      <details>
        <summary>
          <span className="option-name">{job}</span>
          <span>
            <b>{best.name}</b>
            {ours !== best && (
              <small>
                {ours ? `Best we have: ${ours.name}` : "We have none for this"}
              </small>
            )}
          </span>
          <Owned have={best.have} free={best.free} />
        </summary>
        <div className="job-models">
          {models.map((one) => (
            <Choice key={`${one.rank} ${one.name}`} model={one} />
          ))}
        </div>
      </details>
    </li>
  );
}

function Models({ models }: { readonly models: readonly Model[] }) {
  const jobs = [...new Set(models.map((one) => one.job))];
  return (
    <section>
      <h2>Best model for each job</h2>
      {jobs.length === 0 && <p>No model is checked yet.</p>}
      <ul className="options-list">
        {jobs.map((job) => (
          <Job
            key={job}
            job={job}
            models={models.filter((one) => one.job === job).sort(byRank)}
          />
        ))}
      </ul>
    </section>
  );
}

function price({ month_usd, first_month_usd }: Subscription): string {
  if (month_usd === null) return "no monthly price";
  const first =
    first_month_usd === null || first_month_usd === undefined
      ? ""
      : `, first month $${first_month_usd}`;
  return `$${month_usd} a month${first}`;
}

function Plan({ plan }: { readonly plan: Subscription }) {
  const facts = [
    ["Gives", plan.gives],
    [
      "Anime at 1080p",
      plan.anime_seconds_1080p
        ? `about ${plan.anime_seconds_1080p} seconds a month`
        : null,
    ],
    ["Models", plan.models?.join(", ")],
    ["Our agents can use it", plan.agents_can_drive],
    ["We may publish", plan.may_publish],
    ["Catch", plan.catch],
  ].filter(([, fact]) => fact);
  return (
    <li>
      <details>
        <summary>
          <span className="option-name">{plan.name}</span>
          <span>
            <b>
              {plan.advice}: {price(plan)}
            </b>
            <small>{plan.adds}</small>
          </span>
          <Owned have={plan.have} />
        </summary>
        <dl>
          {facts.map(([name, fact]) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd>{fact}</dd>
            </div>
          ))}
        </dl>
        <Checked {...plan} />
      </details>
    </li>
  );
}

function PlanList({ plans }: { readonly plans: readonly Subscription[] }) {
  return (
    <ul className="options-list">
      {plans.map((plan) => (
        <Plan key={plan.name} plan={plan} />
      ))}
    </ul>
  );
}

function Plans({ plans }: { readonly plans: readonly Subscription[] }) {
  const ordered = [...plans].sort(
    (a, b) => Number(b.have) - Number(a.have) || byRank(a, b),
  );
  const isSkipped = (plan: Subscription) =>
    !plan.have && plan.advice === "Skip";
  const skipped = ordered.filter(isSkipped);
  return (
    <section>
      <h2>Subscriptions worth paying</h2>
      {ordered.length === 0 && <p>No subscription is checked yet.</p>}
      <PlanList plans={ordered.filter((plan) => !isSkipped(plan))} />
      {skipped.length > 0 && (
        <details className="plans-skipped">
          <summary>{skipped.length} more we looked at, to skip</summary>
          <PlanList plans={skipped} />
        </details>
      )}
    </section>
  );
}

function Ways({ ways }: { readonly ways: readonly Way[] }) {
  return (
    <section className="board-ways">
      <h2>What we could do next</h2>
      <p>
        Lowest level first, from{" "}
        <a href={sourceAt("types.json")} target="_blank">
          the list of film types
        </a>
        . Open one for ways we have not used.
      </p>
      <ul className="options-list">
        {ways.map(({ id, name, level, next, unused }) => (
          <li key={id}>
            <details>
              <summary>
                <span className="option-name">{name}</span>
                <span>{next || "Nothing is planned."}</span>
                <span className="way-level">Level {level}</span>
              </summary>
              <ul className="way-unused">
                {unused.length === 0 && <li>No other way is recorded.</li>}
                {unused.map((one) => (
                  <li key={one.name}>
                    <b>
                      {one.example?.startsWith("https://") ? (
                        <a href={one.example} target="_blank" rel="noreferrer">
                          {one.name}
                        </a>
                      ) : (
                        one.name
                      )}
                    </b>{" "}
                    {one.what} {one.cost && <small>Cost: {one.cost}</small>}
                  </li>
                ))}
              </ul>
            </details>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function Options({ board }: { readonly board: Board }) {
  return (
    <div className="board-options">
      <Models models={board.models} />
      <Plans plans={board.subscriptions} />
      <Ways ways={board.ways} />
    </div>
  );
}
