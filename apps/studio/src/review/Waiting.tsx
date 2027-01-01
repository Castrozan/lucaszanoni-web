import { Badge } from "@platform/design-system";
import { isWaiting, useDrafts } from "./drafts";

export default function Waiting({ here }: { readonly here: string }) {
  const { drafts } = useDrafts();
  const count = drafts?.filter(isWaiting).length ?? 0;
  return (
    <>
      <a
        href={`${import.meta.env.BASE_URL}dashboard`}
        aria-current={here === "dashboard" ? "page" : undefined}
      >
        Dashboard
      </a>
      <a
        href={`${import.meta.env.BASE_URL}dashboard/review`}
        aria-current={here === "review" ? "page" : undefined}
      >
        Review
        {count > 0 && <Badge aria-label={`${count} waiting`}>{count}</Badge>}
      </a>
    </>
  );
}
