import { ASSETS, type Asset } from "./assets";
import { Header } from "./Header";

function Tile({
  asset,
  wide,
}: {
  readonly asset: Asset;
  readonly wide: boolean;
}) {
  return (
    <a
      href={asset.href}
      className={`group relative block overflow-hidden bg-surface text-foreground no-underline focus-visible:outline-2 focus-visible:outline-primary ${wide ? "sm:col-span-2" : ""}`}
    >
      <img
        src={asset.poster}
        alt=""
        loading={asset.order > 2 ? "lazy" : "eager"}
        className={`block w-full object-cover transition-transform duration-500 motion-safe:group-hover:scale-[1.03] ${wide ? "aspect-[4/3] sm:aspect-[2/1]" : "aspect-[4/3]"}`}
      />
      <div className="flex items-start justify-between gap-4 p-4 md:p-5">
        <div>
          <h2 className="m-0 font-grotesk text-[20px] font-bold tracking-[-0.3px] group-hover:text-primary">
            {asset.title}
          </h2>
          <p className="m-0 mt-1 text-[14px] leading-[1.6] text-muted-foreground">
            {asset.line}
          </p>
        </div>
        <span
          className={`mt-1 shrink-0 border px-2 py-0.5 text-[12px] ${asset.live ? "border-primary text-primary" : "border-border text-muted-foreground"}`}
        >
          {asset.live ? "Live" : "Film"}
        </span>
      </div>
    </a>
  );
}

export function Gallery({ missing }: { readonly missing: boolean }) {
  return (
    <>
      <Header />
      <main className="mx-auto max-w-[1400px] px-4 pb-16 md:px-8">
        <div className="max-w-[760px] py-10 md:py-16">
          <h1 className="m-0 font-grotesk text-[clamp(34px,7vw,68px)] font-bold leading-[1.02] tracking-[-0.03em]">
            Made for films. Yours to play with.
          </h1>
          <p className="m-0 mt-5 text-[15px] leading-[1.7] text-muted-foreground">
            {missing
              ? "That page is not here. These are."
              : "I make short films by writing code. These are the characters and places in them. The ones marked Live are drawn by your browser while you watch."}
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 md:gap-6">
          {ASSETS.map((asset, index) => (
            <Tile key={asset.id} asset={asset} wide={index === 0} />
          ))}
        </div>
      </main>
    </>
  );
}
