import list from "../../../packages/film-assets/pictures/list.json";
import { Page } from "./Page";

const files = import.meta.glob<string>(
  "../../../packages/film-assets/pictures/*.jpg",
  { eager: true, query: "?url", import: "default" },
);

export const PICTURES = list;

export function PicturesPage() {
  return (
    <Page
      here="Pictures"
      title="Pictures"
      intro="Drawn by FLUX.3 Image Klein on my own machines. The handwriting on the signs was added by code."
    >
      <div className="columns-1 gap-4 sm:columns-2 md:gap-6 lg:columns-3">
        {PICTURES.map((picture) => {
          const file =
            files[`../../../packages/film-assets/pictures/${picture.id}.jpg`];
          return (
            <a
              key={picture.id}
              href={file}
              className="mb-6 block break-inside-avoid text-muted-foreground no-underline hover:text-primary"
            >
              <img
                src={file}
                alt=""
                width={picture.width}
                height={picture.height}
                loading="lazy"
                className="block h-auto w-full"
              />
              <span className="block pt-2 text-[14px]">{picture.name}</span>
            </a>
          );
        })}
      </div>
    </Page>
  );
}
