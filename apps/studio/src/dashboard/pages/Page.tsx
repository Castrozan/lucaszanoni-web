import { useEffect, type ReactNode } from "react";
import { Icon } from "../Icon";
import { BOARD } from "../places";
import "../../review/review.css";
import "./pages.css";

export function useTitle(title: string) {
  useEffect(() => {
    document.title = `${title} | Studio`;
  }, [title]);
}

export function Page({
  title,
  up = { name: "Dashboard", href: BOARD },
  act,
  children,
}: {
  readonly title: string;
  readonly up?: { readonly name: string; readonly href: string };
  readonly act: ReactNode;
  readonly children: ReactNode;
}) {
  useTitle(title);
  return (
    <main className="sheet">
      <a className="sheet-up" href={up.href}>
        <Icon name="back" />
        {up.name}
      </a>
      <h1>{title}</h1>
      <div className="sheet-body">{children}</div>
      <aside className="sheet-act" aria-label="What you can do">
        {act}
      </aside>
    </main>
  );
}

export function Card({
  href,
  film,
  cover,
  name,
  mark,
  children,
}: {
  readonly href: string;
  readonly film?: string | null;
  readonly cover?: string | null;
  readonly name: string;
  readonly mark?: ReactNode;
  readonly children?: ReactNode;
}) {
  return (
    <div className="sheet-card">
      <a href={href}>
        {(film || cover) && (
          <span className="sheet-card-picture">
            {cover ? (
              <img src={cover} alt="" />
            ) : (
              <video
                src={`${film}#t=1`}
                preload="metadata"
                muted
                playsInline
                tabIndex={-1}
              />
            )}
            <Icon name="play" />
          </span>
        )}
        <b>{name}</b>
        {mark}
      </a>
      {children}
    </div>
  );
}
