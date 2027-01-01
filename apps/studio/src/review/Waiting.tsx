import { Badge } from "@platform/design-system";
import { isWaiting, useDrafts } from "./drafts";

export default function Waiting({ here }: { readonly here: boolean }) {
  const { drafts } = useDrafts();
  const count = drafts?.filter(isWaiting).length ?? 0;
  return (
    <a
      href={`${import.meta.env.BASE_URL}review`}
      aria-current={here ? "page" : undefined}
    >
      Review
      {count > 0 && <Badge aria-label={`${count} waiting`}>{count}</Badge>}
    </a>
  );
}
