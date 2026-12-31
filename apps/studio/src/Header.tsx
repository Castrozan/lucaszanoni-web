export function Header({ here }: { readonly here?: string }) {
  const link =
    "text-foreground no-underline transition-colors hover:text-primary";
  return (
    <header className="flex h-14 items-center gap-3 px-4 font-grotesk text-[13px] font-bold tracking-[1.5px] md:px-8">
      <span className="h-[10px] w-[10px] shrink-0 bg-primary" />
      <a href="/" className={`${link} max-sm:hidden`}>
        LUCASZANONI
      </a>
      <span className="text-text-faint max-sm:hidden">/</span>
      <a href={import.meta.env.BASE_URL} className={link}>
        STUDIO
      </a>
      {here && (
        <>
          <span className="text-text-faint">/</span>
          <span className="truncate font-mono font-normal tracking-normal text-muted-foreground">
            {here}
          </span>
        </>
      )}
    </header>
  );
}
