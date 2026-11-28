import { findMicroFrontendRoute } from "@platform/config";

const stackWakePath = findMicroFrontendRoute("stack-wake").mountPath;

export function requestStackWake(): void {
  fetch(stackWakePath, {
    method: "GET",
    credentials: "same-origin",
    cache: "no-store",
    keepalive: true,
  }).catch(() => undefined);
}
