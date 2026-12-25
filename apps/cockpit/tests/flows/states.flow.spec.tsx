import { act, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { commandPalette, openCockpit, press } from "../support/cockpit-flow";
import { claudeSession } from "../support/fake-cockpit-server";

const text = () => document.body.textContent ?? "";

describe("dashboard states", () => {
  it("waits for the usage feed", async () => {
    await openCockpit("/", { usage: "loading" });
    expect(text()).toContain("loading live snapshots");
  });

  it("shows the live figures and greets the owner", async () => {
    await openCockpit("/");
    expect(await screen.findByText("$128.00")).toBeDefined();
    expect(
      await screen.findByRole("heading", { name: "Welcome back, Ada." }),
    ).toBeDefined();
  });

  it("says when the usage feed is down", async () => {
    await openCockpit("/", { usage: "unavailable" });
    expect(await screen.findByText("live feed unavailable")).toBeDefined();
  });

  it("greets a visitor without an identity neutrally", async () => {
    await openCockpit("/", { identity: null });
    expect(
      screen.getByRole("heading", { name: "Welcome back." }),
    ).toBeDefined();
  });

  it("serves the dashboard on an unknown path", async () => {
    await openCockpit("/does-not-exist");
    expect(screen.getByRole("heading", { name: /Welcome back/ })).toBeDefined();
  });
});

describe("account states", () => {
  it("names the signed-in owner", async () => {
    await openCockpit("/user");
    expect(await screen.findByText("owner@example.test")).toBeDefined();
  });

  it("waits for an identity it does not have", async () => {
    await openCockpit("/user", { identity: null });
    expect(text()).toContain("Identity resolves once the Access session");
  });
});

describe("session states", () => {
  it("is connecting until the socket opens", async () => {
    await openCockpit("/session", { sockets: "connecting" });
    expect(screen.getByText("connecting")).toBeDefined();
  });

  it("is open once the socket opens", async () => {
    await openCockpit("/session");
    expect(screen.getByRole("button", { name: "Disconnect" })).toBeDefined();
  });

  it("offers to connect again after the socket is refused", async () => {
    await openCockpit("/session", { sockets: "refused" });
    expect(screen.getByRole("button", { name: "Connect" })).toBeDefined();
  });

  it("closes when the owner disconnects", async () => {
    await openCockpit("/session");
    await act(async () =>
      screen.getByRole("button", { name: "Disconnect" }).click(),
    );
    expect(screen.getByRole("button", { name: "Connect" })).toBeDefined();
  });
});

describe("terminal states", () => {
  it("asks for a session when the machine has none", async () => {
    await openCockpit("/terminal");
    expect(text()).toContain("No window");
  });

  it("attaches to the machine's running window", async () => {
    const server = await openCockpit("/terminal", {
      sessions: [claudeSession],
    });
    expect(
      await screen.findByRole("region", { name: "Session terminal" }),
    ).toBeDefined();
    expect(server.connections.map(({ url }) => url)).toContain(
      "ws://kira.test/terminal-session/?terminal=%251",
    );
  });

  it("says it is reconnecting when the machine refuses", async () => {
    const server = await openCockpit("/terminal", {
      sessions: [claudeSession],
    });
    await screen.findByRole("region", { name: "Session terminal" });
    const attached = server.connections.find(({ url }) =>
      url.includes("terminal="),
    );
    act(() => attached?.drop("gone"));
    expect(screen.getByText("Reconnecting to the session")).toBeDefined();
  });
});

describe("reference states", () => {
  it("serves the documentation", async () => {
    await openCockpit("/docs");
    expect(
      screen.getByRole("heading", { name: "System documentation" }),
    ).toBeDefined();
  });

  it.each(["/", "/terminal", "/session", "/docs", "/user"])(
    "opens the palette over %s",
    async (path) => {
      await openCockpit(path);
      await press("Control+b", "k");
      expect(commandPalette()).not.toBeNull();
    },
  );
});
