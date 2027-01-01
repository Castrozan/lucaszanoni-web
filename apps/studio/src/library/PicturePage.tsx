import { useEffect, useRef } from "react";
import { PICTURES, pictureAt } from "./Pictures";
import "./library.css";

const BASE = import.meta.env.BASE_URL;

export function PicturePage({
  picture,
}: {
  readonly picture: (typeof PICTURES)[number];
}) {
  const back = useRef<HTMLAnchorElement>(null);
  const next = useRef<HTMLAnchorElement>(null);
  const at = PICTURES.indexOf(picture);
  const beside = (step: number) =>
    pictureAt(PICTURES[(at + step + PICTURES.length) % PICTURES.length]!.id);
  useEffect(() => {
    const press = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey)
        return;
      if (event.key === "ArrowRight") next.current?.click();
      if (event.key === "ArrowLeft") back.current?.click();
    };
    addEventListener("keydown", press);
    return () => removeEventListener("keydown", press);
  }, []);
  return (
    <main className="picture">
      <img
        key={picture.id}
        src={picture.src}
        alt={picture.name}
        width={picture.width}
        height={picture.height}
      />
      <div className="picture-bar">
        <h1>{picture.name}</h1>
        <a href={`${BASE}#pictures`}>All pictures</a>
        <a ref={back} href={beside(-1)}>
          Previous
        </a>
        <a ref={next} href={beside(1)}>
          Next
        </a>
      </div>
    </main>
  );
}
