import type { Asset, Credit } from "./assets";
import { Library } from "./library/Library";
import { TakeItApart } from "./TakeItApart";
import { Theatre } from "./theatre/Theatre";

function Billing({ credits }: { readonly credits: readonly Credit[] }) {
  const named = (name: string, link?: string) =>
    link ? <a href={link}>{name}</a> : name;
  return (
    <ul className="billing" aria-label="Credits">
      {credits.map((credit) => (
        <li key={`${credit.what}${credit.who}`}>
          <span>{credit.what}</span> <b>{named(credit.who, credit.link)}</b>
          {credit.licence && (
            <span> {named(credit.licence, credit.licenceLink)}</span>
          )}
        </li>
      ))}
    </ul>
  );
}

function About({ asset }: { readonly asset: Asset }) {
  return (
    <section className="about" aria-label={`About ${asset.title}`}>
      <div className="about-words">
        <div>
          <h2>How it was made</h2>
          <p>{asset.made}</p>
        </div>
        {asset.learned && (
          <div>
            <h2>What it taught me</h2>
            <p>{asset.learned}</p>
          </div>
        )}
      </div>
      {asset.stages.length > 1 && (
        <TakeItApart
          key={asset.id}
          stages={asset.stages}
          ratio={asset.look.ratio}
        />
      )}
      <Billing credits={asset.credits} />
    </section>
  );
}

export function Films({
  asset,
  home,
  missing,
}: {
  readonly asset: Asset;
  readonly home: boolean;
  readonly missing: boolean;
}) {
  return (
    <main>
      {missing && (
        <p className="missing" role="status">
          That page is not here. Here is the best film instead.
        </p>
      )}
      <Theatre asset={asset} home={home} />
      <div className="caption">
        <h1>{asset.title}</h1>
        <p>
          {asset.line}
          {asset.live && ` ${asset.hint}`}{" "}
          {home && <a href={asset.href}>How it was made</a>}
        </p>
      </div>
      {!home && <About asset={asset} />}
      <Library onStage={home ? asset.id : null} />
    </main>
  );
}
