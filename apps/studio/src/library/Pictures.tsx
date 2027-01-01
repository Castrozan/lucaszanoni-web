import type { CSSProperties } from "react";
import list from "../../../../packages/film-assets/pictures/list.json";

const files = import.meta.glob<string>(
  "../../../../packages/film-assets/pictures/*.jpg",
  { eager: true, query: "?url", import: "default" },
);

export const PICTURES = list.map((picture) => ({
  ...picture,
  src: files[`../../../../packages/film-assets/pictures/${picture.id}.jpg`]!,
}));

export const pictureAt = (id: string) =>
  `${import.meta.env.BASE_URL}pictures/${id}`;

export const Pictures = ({
  pictures,
}: {
  readonly pictures: typeof PICTURES;
}) => (
  <div className="rows">
    {pictures.map((picture) => (
      <a
        key={picture.id}
        className="tile"
        href={pictureAt(picture.id)}
        style={{ "--r": picture.width / picture.height } as CSSProperties}
      >
        <span className="tile-picture">
          <img src={picture.src} alt="" loading="lazy" />
        </span>
        <span className="tile-name">{picture.name}</span>
      </a>
    ))}
  </div>
);
