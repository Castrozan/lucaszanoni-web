import { ASSETS, type Asset } from "./assets";
import { PICTURES } from "./PicturesPage";
import { Page } from "./Page";
import { POST_COUNT, STYLE_COUNT } from "./references/references";

const LIVE = ASSETS.filter((asset) => asset.live);
const FILMS = ASSETS.filter((asset) => !asset.live);
const TOP_FILMS = FILMS.slice(0, 2);
const OTHER_FILMS = FILMS.slice(2);
const FOCUS = "focus-visible:outline-2 focus-visible:outline-primary";

function Tile({
  asset,
  wide = false,
  eager = false,
}: {
  readonly asset: Asset;
  readonly wide?: boolean;
  readonly eager?: boolean;
}) {
  return (
    <a
      href={asset.href}
      className={`group relative block overflow-hidden bg-surface text-foreground no-underline ${FOCUS} ${wide ? "sm:col-span-2" : ""}`}
    >
      <img
        src={asset.poster}
        alt=""
        loading={eager ? "eager" : "lazy"}
        className={`block w-full object-cover transition-transform duration-500 motion-safe:group-hover:scale-[1.03] ${wide ? "aspect-[4/3] sm:aspect-[2/1]" : "aspect-[8/5]"}`}
      />
      <div className="relative bg-surface p-4 md:p-5">
        <h3 className="m-0 font-grotesk text-[20px] font-bold tracking-[-0.3px] group-hover:text-primary">
          {asset.title}
        </h3>
        <p className="m-0 mt-1 text-[14px] leading-[1.6] text-muted-foreground">
          {asset.line}
        </p>
      </div>
    </a>
  );
}

function Shelf({
  title,
  line,
  children,
}: {
  readonly title: string;
  readonly line: string;
  readonly children: React.ReactNode;
}) {
  return (
    <section className="mb-16">
      <h2 className="m-0 font-grotesk text-[28px] font-bold tracking-[-0.5px]">
        {title}
      </h2>
      <p className="m-0 mb-6 mt-1 text-[14px] leading-[1.7] text-muted-foreground">
        {line}
      </p>
      {children}
    </section>
  );
}

function Door({
  to,
  title,
  line,
}: {
  readonly to: string;
  readonly title: string;
  readonly line: string;
}) {
  return (
    <a
      href={`${import.meta.env.BASE_URL}${to}`}
      className={`group block border border-border p-6 text-foreground no-underline transition-colors hover:border-primary ${FOCUS}`}
    >
      <h3 className="m-0 font-grotesk text-[24px] font-bold group-hover:text-primary">
        {title}
      </h3>
      <p className="m-0 mt-2 text-[14px] leading-[1.7] text-muted-foreground">
        {line}
      </p>
    </a>
  );
}

export function Gallery({ missing }: { readonly missing: boolean }) {
  return (
    <Page
      title="Made for films. Yours to play with."
      intro={
        missing
          ? "That page is not here. These are."
          : "I make short films, mostly by writing code. Here are the films, the characters and places in them, and what I learn from."
      }
    >
      <Shelf title="Films" line="Finished films, studies and first tries.">
        <div className="mb-4 grid gap-4 sm:grid-cols-2 md:mb-6 md:gap-6">
          {TOP_FILMS.map((asset) => (
            <Tile key={asset.id} asset={asset} eager />
          ))}
        </div>
        <div className="grid gap-4 sm:grid-cols-2 md:gap-6 lg:grid-cols-3">
          {OTHER_FILMS.map((asset) => (
            <Tile key={asset.id} asset={asset} />
          ))}
        </div>
      </Shelf>

      <Shelf
        title="Live"
        line="Your browser draws these while you watch. Touch them."
      >
        <div className="grid gap-4 sm:grid-cols-2 md:gap-6">
          {LIVE.map((asset, index) => (
            <Tile
              key={asset.id}
              asset={asset}
              wide={index % 3 === 0 && index < 4}
            />
          ))}
        </div>
      </Shelf>
      <div className="grid gap-4 sm:grid-cols-2 md:gap-6 lg:grid-cols-3">
        <Door
          to="standing"
          title="Where it stands"
          line="What works, what does not yet, and what I learned."
        />
        <Door
          to="references"
          title="References"
          line={`${POST_COUNT} posts and ${STYLE_COUNT} style demos by other people, with their names on them.`}
        />
        {import.meta.env.DEV && (
          <Door
            to="review"
            title="Review"
            line="Unfinished films on this Mac, waiting for a verdict."
          />
        )}
        <Door
          to="pictures"
          title="Pictures"
          line={`${PICTURES.length} still pictures from my own machines.`}
        />
      </div>
    </Page>
  );
}
