import { lazy } from "react";
import { ClipPage } from "../clips/ClipPage";
import { ReviewPage } from "./ReviewPage";

const DashboardPage = lazy(() =>
  import("../dashboard/DashboardPage").then((page) => ({
    default: page.DashboardPage,
  })),
);

export default function Local({ page }: { readonly page: string }) {
  if (page === "dashboard") return <DashboardPage />;
  return page === "review" ? <ReviewPage /> : <ClipPage />;
}
