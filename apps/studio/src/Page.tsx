import type { ReactNode } from "react";
import { Header } from "./Header";

export interface PageProps {
  readonly here?: string;
  readonly title: string;
  readonly intro: ReactNode;
  readonly children: ReactNode;
}

export function Page({ here, title, intro, children }: PageProps) {
  return (
    <>
      <Header here={here} />
      <main className="mx-auto max-w-[1400px] px-4 pb-16 md:px-8">
        <div className="max-w-[760px] py-10 md:py-16">
          <h1 className="m-0 font-grotesk text-[clamp(34px,7vw,68px)] font-bold leading-[1.02] tracking-[-0.03em]">
            {title}
          </h1>
          <p className="m-0 mt-5 text-[15px] leading-[1.7] text-muted-foreground">
            {intro}
          </p>
        </div>
        {children}
      </main>
    </>
  );
}
