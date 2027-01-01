import {
  Card,
  CardContent,
  CardHeader,
  Table,
  TableBody,
  TableCell,
  TableRow,
} from "@platform/design-system";
import type { Asset, Credit } from "./assets";
import { Library } from "./library/Library";
import { TakeItApart } from "./TakeItApart";
import { Theatre } from "./theatre/Theatre";

function Credits({ credits }: { readonly credits: readonly Credit[] }) {
  const named = (name: string, link?: string) =>
    link ? <a href={link}>{name}</a> : name;
  return (
    <div className="credits">
      <Table aria-label="Credits">
        <TableBody>
          {credits.map((credit) => (
            <TableRow key={`${credit.what}${credit.who}`}>
              <TableCell>{credit.what}</TableCell>
              <TableCell>{named(credit.who, credit.link)}</TableCell>
              <TableCell>
                {credit.licence && named(credit.licence, credit.licenceLink)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

function Words({
  title,
  children,
}: {
  readonly title: string;
  readonly children: string;
}) {
  return (
    <Card className="card">
      <CardHeader>
        <h2>{title}</h2>
      </CardHeader>
      <CardContent>
        <p>{children}</p>
      </CardContent>
    </Card>
  );
}

function About({ asset }: { readonly asset: Asset }) {
  return (
    <section className="about" aria-label={`About ${asset.title}`}>
      <div className="about-words">
        <Words title="How it was made">{asset.made}</Words>
        {asset.learned && (
          <Words title="What it taught me">{asset.learned}</Words>
        )}
      </div>
      {asset.stages.length > 1 && (
        <TakeItApart
          key={asset.id}
          stages={asset.stages}
          ratio={asset.look.ratio}
        />
      )}
      <Credits credits={asset.credits} />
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
