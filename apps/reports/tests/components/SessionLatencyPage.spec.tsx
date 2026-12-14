import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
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
              day: "2026-11-14",
              sessionCount: 1,
              activeSeconds: 3600,
              modelSeconds: 0,
              toolBlockedSeconds: 3600,
              delegationSeconds: 0,
              harnessGapSeconds: 0,
            },
            {
              day: "2026-11-28",
              sessionCount: 2,
              activeSeconds: 3600,
              modelSeconds: 1440,
              toolBlockedSeconds: 2160,
              delegationSeconds: 0,
              harnessGapSeconds: 0,
            },
            {
              day: "2026-12-03",
              sessionCount: 1,
              activeSeconds: 600,
              modelSeconds: 300,
              toolBlockedSeconds: 300,
              delegationSeconds: 0,
              harnessGapSeconds: 0,
            },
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

function figuresIn(section: HTMLElement): string[][] {
  return Array.from(section.querySelectorAll("dl > div")).map((figure) =>
    Array.from(figure.querySelectorAll("dt, dd")).map(
      (part) => part.textContent ?? "",
    ),
  );
}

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

  it("compares each harness tool-blocked share over the latest 7 days with the 7 before them next to the target", async () => {
    render(<SessionLatencyPage />);

    const claudeSection = await screen.findByRole("region", { name: "claude" });
    expect(figuresIn(claudeSection)).toEqual([
      ["previous 7 days · 11-23 to 11-29", "60.0%", "of 1.0 active h"],
      ["latest 7 days · 11-30 to 12-06", "34.4%", "of 2.7 active h"],
      ["change", "−25.6 pp", "percentage points"],
      ["target", "20%", "of active time"],
    ]);
  });

  it("shows dashes for periods without active time", async () => {
    render(<SessionLatencyPage />);

    const codexSection = await screen.findByRole("region", { name: "codex" });
    expect(figuresIn(codexSection).map((figure) => figure[1])).toEqual([
      "–",
      "–",
      "–",
      "20%",
    ]);
  });

  it("charts every day of the window oldest first against the target with a text alternative", async () => {
    render(<SessionLatencyPage />);

    const claudeSection = await screen.findByRole("region", { name: "claude" });
    const chart = within(claudeSection).getByRole("img", {
      name: /^claude tool-blocked share per day from 2026-11-23 to 2026-12-06, 60\.0% over the previous 7 days, 34\.4% over the latest 7 days, target 20%/,
    });
    const chartedDays = Array.from(chart.querySelectorAll("[data-day]"));
    expect(chartedDays).toHaveLength(14);
    expect(chartedDays[0]?.getAttribute("data-day")).toBe("2026-11-23");
    expect(chartedDays[13]?.getAttribute("data-day")).toBe("2026-12-06");
    expect(chart.querySelector("[data-target-line]")).not.toBeNull();
    expect(chart.textContent).toContain("target 20%");
    expect(chart.querySelectorAll("[data-period]")).toHaveLength(2);
  });

  it("draws a day with little active time as a hollow ring rather than a full point", async () => {
    render(<SessionLatencyPage />);

    const claudeSection = await screen.findByRole("region", { name: "claude" });
    const chart = within(claudeSection).getByRole("img");
    const markOf = (day: string) =>
      chart.querySelector(`[data-day="${day}"] circle`);
    expect(markOf("2026-12-05")?.getAttribute("class")).toContain(
      "fill-foreground",
    );
    expect(markOf("2026-12-03")?.getAttribute("class")).toContain("fill-none");
    expect(markOf("2026-12-03")?.getAttribute("r") ?? "").not.toBe(
      markOf("2026-12-05")?.getAttribute("r"),
    );
    expect(markOf("2026-12-06")).toBeNull();
    expect(
      chart.querySelector('[data-day="2026-12-03"] title')?.textContent,
    ).toBe(
      "2026-12-03: 50.0% tool-blocked of 0.2 active h, too little time to judge",
    );
    expect(within(claudeSection).getByText(/too thin to judge/)).toBeTruthy();
  });

  it("names the reported days that fall before the charted days", async () => {
    render(<SessionLatencyPage />);

    const claudeSection = await screen.findByRole("region", { name: "claude" });
    expect(
      within(claudeSection).getByText(
        "before the charted days, only in the table: 2026-11-14",
      ),
    ).toBeTruthy();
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
      ["2026-12-03", "1", "0.2", "50.0%", "50.0%", "0.0%", "0.0%"],
      ["2026-11-28", "2", "1.0", "40.0%", "60.0%", "0.0%", "0.0%"],
      ["2026-11-14", "1", "1.0", "0.0%", "100.0%", "0.0%", "0.0%"],
    ]);
  });

  it("marks day rows with too little active time to judge", async () => {
    const { container } = render(<SessionLatencyPage />);

    await waitFor(() => expect(screen.getByText("claude")).toBeTruthy());
    expect(
      Array.from(container.querySelectorAll("tbody tr")).map((row) =>
        row.getAttribute("data-weight"),
      ),
    ).toEqual(["none", "full", "full", "thin", "full", "full"]);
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

  it("says plainly that a harness without days had no sessions and draws no chart for it", async () => {
    render(<SessionLatencyPage />);

    const codexSection = await screen.findByRole("region", { name: "codex" });
    expect(
      within(codexSection).getByText("no sessions in this window"),
    ).toBeTruthy();
    expect(within(codexSection).queryByRole("img")).toBeNull();
    expect(within(codexSection).queryByRole("table")).toBeNull();
  });

  it("shows no figures when no harness reported a day", async () => {
    stubFetchResponding({
      ok: true,
      status: 200,
      body: {
        ...ingestedRecord,
        event: {
          ...ingestedRecord.event,
          payload: {
            ...ingestedRecord.event.payload,
            harnesses: [{ harness: "codex", days: [] }],
          },
        },
      },
    });
    render(<SessionLatencyPage />);

    const codexSection = await screen.findByRole("region", { name: "codex" });
    expect(
      within(codexSection).getByText("no sessions in this window"),
    ).toBeTruthy();
    expect(codexSection.querySelector("dl")).toBeNull();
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
