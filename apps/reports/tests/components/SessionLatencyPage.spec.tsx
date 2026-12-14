import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { SessionLatencyPage } from "../../src/components/SessionLatencyPage";
import { agentSessionLatencySnapshotUrl } from "../../src/data/agent-session-latency-snapshot";

const ingestedRecord = {
  receivedAt: "2026-12-13T21:30:09.000Z",
  event: {
    topic: "agent-session-latency",
    schemaVersion: 1,
    producedAt: "2026-12-13T21:30:02.410Z",
    producer: "dotfiles-session-latency-exporter",
    payload: {
      recordedAt: "2026-12-13T21:30:00Z",
      machineLabel: "71fc83e765e0",
      windowDays: 14,
      harnesses: [
        {
          harness: "claude",
          days: [
            {
              day: "2026-12-05",
              sessionCount: 3,
              activeSeconds: 7200,
              modelSeconds: 3600,
              toolBlockedSeconds: 3000,
              delegationSeconds: 720,
              harnessGapSeconds: 600,
            },
            {
              day: "2026-12-06",
              sessionCount: 0,
              activeSeconds: 0,
              modelSeconds: 0,
              toolBlockedSeconds: 0,
              delegationSeconds: 0,
              harnessGapSeconds: 0,
            },
            {
              day: "2026-12-04",
              sessionCount: 1,
              activeSeconds: 1800,
              modelSeconds: 900,
              toolBlockedSeconds: 0,
              delegationSeconds: 0,
              harnessGapSeconds: 900,
            },
          ],
        },
        { harness: "codex", days: [] },
      ],
    },
  },
};

function stubFetchResponding(response: {
  readonly ok: boolean;
  readonly status: number;
  readonly body: unknown;
}) {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockImplementation((requestedUrl: string) =>
      Promise.resolve({
        ok: response.ok,
        status: response.status,
        json: () =>
          Promise.resolve(
            requestedUrl === agentSessionLatencySnapshotUrl
              ? response.body
              : null,
          ),
      }),
    ),
  );
}

beforeEach(() => {
  stubFetchResponding({ ok: true, status: 200, body: ingestedRecord });
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("SessionLatencyPage", () => {
  it("titles the page and shows a loading status before the snapshot arrives", () => {
    render(<SessionLatencyPage />);
    expect(
      screen.getByRole("heading", { name: "Agent session latency" }),
    ).toBeTruthy();
    expect(screen.getByRole("status").textContent).toBe("loading snapshot");
  });

  it("shows the machine, the recording moment and the window of the snapshot", async () => {
    render(<SessionLatencyPage />);

    await waitFor(() => expect(screen.getByText("71fc83e765e0")).toBeTruthy());
    expect(screen.getByText("recorded 2026-12-13 21:30 UTC")).toBeTruthy();
    expect(screen.getByText("14 day window")).toBeTruthy();
  });

  it("states each harness tool-blocked share over the window next to the target", async () => {
    const { container } = render(<SessionLatencyPage />);

    await waitFor(() => expect(screen.getByText("claude")).toBeTruthy());
    const claudeSection = container.querySelectorAll("section")[0];
    expect(claudeSection?.textContent).toContain("33.3%");
    expect(claudeSection?.textContent).toContain("target 20%");
    const codexSection = container.querySelectorAll("section")[1];
    expect(codexSection?.textContent).toContain("–");
    expect(codexSection?.textContent).toContain("target 20%");
  });

  it("lists the days of a harness newest first with shares of active time", async () => {
    const { container } = render(<SessionLatencyPage />);

    await waitFor(() => expect(screen.getByText("claude")).toBeTruthy());
    const rows = Array.from(container.querySelectorAll("tbody tr")).map((row) =>
      Array.from(row.querySelectorAll("td")).map((cell) => cell.textContent),
    );
    expect(rows).toEqual([
      ["2026-12-06", "0", "0.0", "–", "–", "–", "–"],
      ["2026-12-05", "3", "2.0", "50.0%", "41.7%", "10.0%", "8.3%"],
      ["2026-12-04", "1", "0.5", "50.0%", "0.0%", "0.0%", "50.0%"],
    ]);
  });

  it("names the columns of the day table", async () => {
    const { container } = render(<SessionLatencyPage />);

    await waitFor(() => expect(screen.getByText("claude")).toBeTruthy());
    expect(
      Array.from(container.querySelectorAll("thead th")).map(
        (cell) => cell.textContent,
      ),
    ).toEqual([
      "day",
      "sessions",
      "active time (h)",
      "model %",
      "tool-blocked %",
      "subagent waits %",
      "harness gap %",
    ]);
  });

  it("says plainly that a harness without days had no sessions", async () => {
    render(<SessionLatencyPage />);

    await waitFor(() =>
      expect(screen.getByText("no sessions in this window")).toBeTruthy(),
    );
  });

  it("says nothing was ingested when the snapshot does not exist", async () => {
    stubFetchResponding({ ok: false, status: 404, body: null });
    render(<SessionLatencyPage />);

    await waitFor(() =>
      expect(screen.getByRole("status").textContent).toBe(
        "nothing ingested yet",
      ),
    );
    expect(screen.queryByText("14 day window")).toBeNull();
  });

  it("says the snapshot is malformed when the record breaks the contract", async () => {
    stubFetchResponding({ ok: true, status: 200, body: { invalid: true } });
    render(<SessionLatencyPage />);

    await waitFor(() =>
      expect(screen.getByRole("status").textContent).toBe("snapshot malformed"),
    );
  });

  it("says the snapshot is unavailable when storage refuses the read", async () => {
    stubFetchResponding({ ok: false, status: 403, body: null });
    render(<SessionLatencyPage />);

    await waitFor(() =>
      expect(screen.getByRole("status").textContent).toBe(
        "snapshot unavailable",
      ),
    );
  });
});
