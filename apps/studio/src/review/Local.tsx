import { lazy } from "react";
import { ClipPage } from "../clips/ClipPage";
import { sendUnsent } from "./outbox";
import { ReviewPage } from "./ReviewPage";
import { useLogin } from "./useLogin";

sendUnsent();

const DashboardPage = lazy(() =>
  import("../dashboard/DashboardPage").then((page) => ({
    default: page.DashboardPage,
  })),
);

export default function Local({
  page,
  rest,
}: {
  readonly page: string;
  readonly rest: readonly string[];
}) {
  useLogin();
  if (page === "dashboard") return <DashboardPage at={rest} />;
  return page === "review" ? <ReviewPage /> : <ClipPage />;
}
