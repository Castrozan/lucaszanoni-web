import { Button } from "@platform/design-system";
import {
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
} from "react";
import list from "../../../../packages/film-assets/pictures/list.json";

const files = import.meta.glob<string>(
  "../../../../packages/film-assets/pictures/*.jpg",
  { eager: true, query: "?url", import: "default" },
);

export const PICTURES = list.map((picture) => ({
  ...picture,
  src: files[`../../../../packages/film-assets/pictures/${picture.id}.jpg`]!,
}));

export function Pictures({ pictures }: { readonly pictures: typeof PICTURES }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [at, setAt] = useState(0);
  const shown = pictures[at] ?? pictures[0]!;
  const move = (step: number) =>
    setAt((now) => (now + step + pictures.length) % pictures.length);
  const press = (event: KeyboardEvent) => {
    if (event.key === "ArrowRight") move(1);
    if (event.key === "ArrowLeft") move(-1);
  };
  return (
    <>
      <div className="rows">
        {pictures.map((picture, index) => (
          <button
            key={picture.id}
            type="button"
            className="tile"
            style={{ "--r": picture.width / picture.height } as CSSProperties}
            onClick={() => {
              setAt(index);
              dialog.current?.showModal();
            }}
          >
            <span className="tile-picture">
              <img src={picture.src} alt="" loading="lazy" />
            </span>
            <span className="tile-name">{picture.name}</span>
          </button>
        ))}
      </div>
      <dialog
        ref={dialog}
        className="picture"
        aria-label={shown.name}
        onKeyDown={press}
        onClick={(event) => {
          if (event.target === dialog.current) dialog.current.close();
        }}
      >
        <img src={shown.src} alt={shown.name} />
        <div className="picture-bar">
          <p>{shown.name}</p>
          <Button
            type="button"
            variant="terminal"
            size="lg"
            onClick={() => move(-1)}
          >
            Back
          </Button>
          <Button
            type="button"
            variant="terminal"
            size="lg"
            onClick={() => move(1)}
          >
            Next
          </Button>
          <Button
            type="button"
            variant="terminal"
            size="lg"
            onClick={() => dialog.current?.close()}
          >
            Close
          </Button>
        </div>
      </dialog>
    </>
  );
}
