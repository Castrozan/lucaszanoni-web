import { ClipPage } from "../clips/ClipPage";
import { ReviewPage } from "./ReviewPage";

export default function Local({ page }: { readonly page: string }) {
  return page === "review" ? <ReviewPage /> : <ClipPage />;
}
