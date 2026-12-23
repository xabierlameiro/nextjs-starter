import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import UseCacheExamplePage from "./page";

vi.mock("next/cache", () => ({
  cacheLife: vi.fn(),
  cacheTag: vi.fn(),
  updateTag: vi.fn(),
}));

describe("UseCacheExamplePage", () => {
  it("should render the example heading", async () => {
    render(await UseCacheExamplePage());
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "'use cache' example",
    );
  });

  it("should render the snapshot timestamp in a time element", async () => {
    render(await UseCacheExamplePage());
    const timeElement = document.querySelector("time");
    expect(timeElement).toBeInTheDocument();
    expect(timeElement).toHaveAttribute("datetime", timeElement?.textContent);
  });

  it("should render the refresh form with a submit button", async () => {
    render(await UseCacheExamplePage());
    expect(
      screen.getByRole("button", { name: "Refresh snapshot" }),
    ).toHaveAttribute("type", "submit");
  });

  it("should render the main content landmark with correct id", async () => {
    render(await UseCacheExamplePage());
    expect(document.getElementById("maincontent")).toBeInTheDocument();
  });
});
