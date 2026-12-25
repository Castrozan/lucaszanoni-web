import { act, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import {
  commandPalette,
  currentPath,
  openCockpit,
  press,
  selectedCommand,
  typeInto,
} from "../support/cockpit-flow";

describe("cockpit leader-key bindings", () => {
  it("leader then g then e navigates to the session view", async () => {
    await openCockpit("/");
    await press("Control+b", "g", "e");
    expect(currentPath()).toBe("/cockpit/session");
  });

  it("leader then g then t navigates to the terminal view", async () => {
    await openCockpit("/");
    await press("Control+b", "g", "t");
    expect(currentPath()).toBe("/cockpit/terminal");
  });

  it("leader then k opens the command palette", async () => {
    await openCockpit("/");
    await press("Control+b", "k");
    expect(commandPalette()).not.toBeNull();
  });

  it("a leader sequence escapes a terminal that holds focus", async () => {
    await openCockpit("/session");
    const terminalInput = screen.getByRole("textbox", {
      name: "Terminal input",
    });
    act(() => terminalInput.focus());
    expect(document.activeElement).toBe(terminalInput);
    await press("Control+b", "g", "d");
    expect(currentPath()).toBe("/cockpit/");
  });

  it("escape while armed cancels the pending leader chord", async () => {
    await openCockpit("/");
    await press("Control+b", "Escape", "g", "e");
    expect(currentPath()).toBe("/cockpit/");
  });

  it("the armed chord disarms after the arm timeout elapses", async () => {
    await openCockpit("/");
    vi.useFakeTimers();
    await press("Control+b");
    act(() => {
      vi.advanceTimersByTime(1700);
    });
    await press("g", "e");
    expect(currentPath()).toBe("/cockpit/");
  });

  it("the leader chord is suppressed while an editable element is focused", async () => {
    await openCockpit("/");
    await press("Control+k");
    const search = screen.getByRole("textbox", { name: "Search commands" });
    act(() => search.focus());
    await press("Control+b", "g", "e");
    expect(currentPath()).toBe("/cockpit/");
    expect(commandPalette()).not.toBeNull();
  });
});

describe("command palette keyboard control", () => {
  it("typing a query fuzzy-filters the command list", async () => {
    await openCockpit("/");
    await press("Control+b", "k");
    await typeInto("Search commands", "User");
    expect(screen.getByRole("option", { name: /Go to User/ })).toBeDefined();
    expect(
      screen.queryByRole("option", { name: /Go to Dashboard/ }),
    ).toBeNull();
  });

  it("arrow keys move the command selection and reverse it", async () => {
    await openCockpit("/");
    await press("Control+b", "k");
    expect(selectedCommand()).toMatch(/Go to Dashboard/);
    await press("ArrowDown");
    expect(selectedCommand()).toMatch(/Go to Terminal/);
    await press("ArrowUp");
    expect(selectedCommand()).toMatch(/Go to Dashboard/);
  });

  it("enter runs the selected command then closes the palette", async () => {
    await openCockpit("/");
    await press("Control+b", "k");
    await typeInto("Search commands", "User");
    await press("Enter");
    expect(currentPath()).toBe("/cockpit/user");
    expect(commandPalette()).toBeNull();
  });

  it("escape closes the palette without running a command", async () => {
    await openCockpit("/");
    await press("Control+b", "k", "Escape");
    expect(commandPalette()).toBeNull();
    expect(currentPath()).toBe("/cockpit/");
  });
});
