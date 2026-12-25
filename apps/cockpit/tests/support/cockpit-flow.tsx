import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { QueryClient } from "@tanstack/react-query";
import { COCKPIT_MOUNT_PATH } from "@platform/config";
import { afterEach, vi } from "vitest";
import { CockpitRoot } from "../../src/CockpitRoot";
import {
  FakeCockpitServer,
  FakeWebSocket,
  type FakeCockpitServerState,
} from "./fake-cockpit-server";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  window.localStorage.clear();
});

export async function openCockpit(
  path: string,
  serverState: Partial<FakeCockpitServerState> = {},
): Promise<FakeCockpitServer> {
  const server = new FakeCockpitServer(serverState);
  FakeWebSocket.server = server;
  vi.stubEnv("VITE_COCKPIT_REAL_COMPUTE", "true");
  vi.stubEnv(
    "VITE_COCKPIT_WORKSPACE_MACHINES",
    "kira:Kira:ws://kira.test/lifecycle",
  );
  vi.stubGlobal("fetch", server.fetch);
  vi.stubGlobal("WebSocket", FakeWebSocket);
  window.history.replaceState(
    null,
    "",
    `${COCKPIT_MOUNT_PATH}${path.slice(1)}`,
  );
  await act(async () => {
    render(
      <CockpitRoot
        queryClient={
          new QueryClient({ defaultOptions: { queries: { retry: false } } })
        }
      />,
    );
  });
  return server;
}

export async function press(...keys: string[]) {
  for (const chord of keys) {
    const parts = chord.split("+");
    const key = parts[parts.length - 1] ?? chord;
    await act(async () => {
      fireEvent.keyDown(document.activeElement ?? document.body, {
        key,
        ctrlKey: parts.includes("Control"),
        shiftKey: parts.includes("Shift"),
      });
    });
  }
}

export async function typeInto(name: string, value: string) {
  await act(async () => {
    fireEvent.change(screen.getByRole("textbox", { name }), {
      target: { value },
    });
  });
}

export const currentPath = () => window.location.pathname;
export const commandPalette = () =>
  screen.queryByRole("dialog", { name: "Command palette" });
export const selectedCommand = () =>
  screen.getByRole("option", { selected: true }).textContent;
