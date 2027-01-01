import { lazy, Suspense } from "react";
import { ASSETS, type Asset, type Credit } from "./assets";
import { Header } from "./Header";
import { TakeItApart } from "./TakeItApart";

const FilmPlayer = lazy(() =>
  import("./FilmPlayer").then((module) => ({ default: module.FilmPlayer })),
);

const LINK =
  "text-foreground underline decoration-primary underline-offset-4 hover:text-primary";

function CreditLine({ credit }: { readonly credit: Credit }) {
  return (
    <li className="border-t border-border py-3">
      <span className="text-muted-foreground">{credit.what}: </span>
      {credit.link ? (
        <a className={LINK} href={credit.link}>
          {credit.who}
        </a>
      ) : (
        credit.who
      )}
      {credit.licence && (
        <span className="text-muted-foreground">
          {", "}
          {credit.licenceLink ? (
            <a className={LINK} href={credit.licenceLink}>
              {credit.licence}
            </a>
          ) : (
            credit.licence
          )}
        </span>
      )}
    </li>
  );
}

export function AssetPage({ asset }: { readonly asset: Asset }) {
  const next = ASSETS[(ASSETS.indexOf(asset) + 1) % ASSETS.length]!;
  return (
    <>
      <Header here={asset.title} />
      <main>
        {asset.film && !asset.live ? (
          <div className="bg-black">
            <Suspense
              fallback={
                <img
                  src={asset.poster}
                  alt=""
                  className="mx-auto block aspect-video max-h-[calc(100dvh-11.5rem)]"
                />
              }
            >
              <FilmPlayer
                src={asset.film}
                title={asset.title}
                poster={asset.poster}
              />
            </Suspense>
          </div>
        ) : (
          <iframe
            title={asset.title}
            src={`${import.meta.env.BASE_URL}stage.html?asset=${asset.id}`}
            allow="fullscreen; autoplay"
            className="block h-[calc(100dvh-11.5rem)] min-h-[380px] w-full border-0 bg-surface"
          />
        )}
        {asset.stages.length > 1 && (
          <TakeItApart key={asset.id} stages={asset.stages} />
        )}
        <div className="mx-auto grid max-w-[1400px] gap-x-12 gap-y-8 px-4 py-6 text-[14px] leading-[1.7] md:grid-cols-2 md:px-8">
          <div>
            <h1 className="m-0 font-grotesk text-[28px] font-bold tracking-[-0.5px]">
              {asset.title}
            </h1>
            <p className="m-0 mt-2">{asset.hint}</p>
            <p className="m-0 mt-4 max-w-[60ch] text-muted-foreground">
              {asset.made}
            </p>
            {asset.learned && (
              <>
                <h2 className="m-0 mt-6 pb-2 font-grotesk text-[16px] font-bold">
                  What we learned
                </h2>
                <p className="m-0 max-w-[60ch]">{asset.learned}</p>
              </>
            )}
          </div>
          <div>
            <h2 className="m-0 pb-3 font-grotesk text-[16px] font-bold">
              Who made it
            </h2>
            <ul className="m-0 list-none p-0">
              {asset.credits.map((credit) => (
                <CreditLine key={credit.what} credit={credit} />
              ))}
            </ul>
            <a
              href={next.href}
              className={`${LINK} mt-5 inline-flex min-h-11 items-center`}
            >
              Next: {next.title}
            </a>
          </div>
        </div>
      </main>
    </>
  );
}
