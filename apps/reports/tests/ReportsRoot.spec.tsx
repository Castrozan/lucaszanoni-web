import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { ReportsRoot } from "../src/ReportsRoot";

afterEach(cleanup);

function renderReportsRootAt(path: string) {
  window.history.pushState({}, "", path);
  return render(<ReportsRoot />);
}

describe("ReportsRoot routing", () => {
  it("renders the agent instructions report, not the hub, at the baseline route", () => {
    const { container } = renderReportsRootAt(
      "/engineering/dotfiles/reports/baseline/",
    );
    expect(container.querySelector("iframe")).toBeNull();
    expect(screen.getByText("agent instructions report")).toBeTruthy();
    expect(screen.queryByText("dotfiles reports")).toBeNull();
  });

  it("renders the coverage iframe, not the hub, at the coverage route", () => {
    const { container } = renderReportsRootAt(
      "/engineering/dotfiles/reports/coverage/",
    );
    const iframe = container.querySelector("iframe");
    expect(iframe?.getAttribute("src")).toBe(
      "https://lucaszanoni.com/engineering/dotfiles/reports/data/reports/coverage/index.html",
    );
    expect(screen.queryByText("dotfiles reports")).toBeNull();
  });

  it("renders the agent session latency page, not the hub, at the latency route", () => {
    renderReportsRootAt("/engineering/dotfiles/reports/latency/");
    expect(
      screen.getByRole("heading", { name: "Agent session latency" }),
    ).toBeTruthy();
    expect(screen.queryByText("dotfiles reports")).toBeNull();
  });

  it("renders the ingestion topics hub, not the reports hub, at the topics route", () => {
    renderReportsRootAt("/engineering/dotfiles/reports/topics/");
    expect(screen.getByText("ingestion topics")).toBeTruthy();
    expect(screen.queryByText("dotfiles reports")).toBeNull();
  });

  it("still renders the hub at the reports root", () => {
    renderReportsRootAt("/engineering/dotfiles/reports/");
    expect(screen.getByText("dotfiles reports")).toBeTruthy();
  });
});
