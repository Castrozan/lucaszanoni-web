import { describe, expect, it } from "vitest";
import {
  buildPlatformSessions,
  findActiveLocation,
  nextWindowIndex,
  previousWindowIndex,
} from "../src/platform-sessions";

describe("buildPlatformSessions", () => {
  const sessions = buildPlatformSessions();

  it("derives top-level sessions from the registry and excludes db", () => {
    const ids = sessions.map((session) => session.id);
    expect(ids).toContain("shell");
    expect(ids).toContain("stack-launcher");
    expect(ids).toContain("studio");
    expect(ids).not.toContain("db");
    expect(ids).not.toContain("stack-wake");
  });

  it("lists mountPath children for a session", () => {
    const stack = sessions.find((session) => session.id === "stack-launcher");
    expect(stack?.windows.map((window) => window.id)).toEqual([
      "stack-launcher",
      "stack-wake",
    ]);
  });

  it("lists declared windows for reports", () => {
    const reports = sessions.find((session) => session.id === "reports");
    expect(reports?.windows.map((window) => window.label)).toEqual([
      "Reports",
      "Quality",
      "Baseline",
      "Coverage",
      "Latency",
    ]);
  });

  it("gives a session with no declarations or children a single self window", () => {
    const studio = sessions.find((session) => session.id === "studio");
    expect(studio?.windows).toHaveLength(1);
    expect(studio?.windows[0]?.path).toBe("/studio/");
  });
});

describe("findActiveLocation", () => {
  const sessions = buildPlatformSessions();

  it("matches the deepest session by mountPath prefix", () => {
    const location = findActiveLocation(
      sessions,
      "/engineering/dotfiles/reports/something",
    );
    expect(location?.session.id).toBe("reports");
    expect(location?.window.id).toBe("reports");
  });

  it("matches the child window when the pathname is under it", () => {
    const location = findActiveLocation(sessions, "/stack/wake/x");
    expect(location?.session.id).toBe("stack-launcher");
    expect(location?.window.id).toBe("stack-wake");
  });

  it("matches a declared window subpage", () => {
    const reportsQuality = findActiveLocation(
      sessions,
      "/engineering/dotfiles/reports/quality",
    );
    expect(reportsQuality?.session.id).toBe("reports");
    expect(reportsQuality?.window.id).toBe("reports-quality");
    const reportsLatency = findActiveLocation(
      sessions,
      "/engineering/dotfiles/reports/latency",
    );
    expect(reportsLatency?.window.id).toBe("reports-latency");
  });

  it("matches a session whose pathname is missing the trailing slash", () => {
    expect(
      findActiveLocation(sessions, "/dynamic-ia-interfaces")?.session.id,
    ).toBe("dynamic-ia-interfaces");
    expect(findActiveLocation(sessions, "/stack")?.session.id).toBe(
      "stack-launcher",
    );
  });

  it("treats home as the catch-all session for paths under no other app", () => {
    expect(findActiveLocation(sessions, "/")?.session.id).toBe("shell");
    expect(findActiveLocation(sessions, "/random")?.session.id).toBe("shell");
    expect(findActiveLocation(sessions, "/studio/")?.session.id).toBe("studio");
  });

  it("returns null when the pathname matches no session", () => {
    expect(findActiveLocation(sessions, "")).toBeNull();
    expect(findActiveLocation([], "/")).toBeNull();
  });
});

describe("window index helpers", () => {
  it("cycles next and previous with wraparound", () => {
    expect(nextWindowIndex(3, 2)).toBe(0);
    expect(previousWindowIndex(3, 0)).toBe(2);
    expect(nextWindowIndex(0, 0)).toBe(-1);
    expect(previousWindowIndex(0, 0)).toBe(-1);
  });
});
