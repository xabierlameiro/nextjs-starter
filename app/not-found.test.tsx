import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import NotFound from "./not-found";

describe("NotFound", () => {
  it("should render the 404 heading", () => {
    render(<NotFound />);

    expect(
      screen.getByRole("heading", { name: /page not found/i }),
    ).toBeInTheDocument();
  });

  it("should render the 404 status code label", () => {
    render(<NotFound />);

    expect(screen.getByText("404")).toBeInTheDocument();
  });

  it("should render a link to return home", () => {
    render(<NotFound />);

    const link = screen.getByRole("link", { name: /go back home/i });
    expect(link).toBeInTheDocument();
    expect(link).toHaveAttribute("href", "/");
  });

  it("should render a main element with the correct id for skip-link navigation", () => {
    render(<NotFound />);

    expect(screen.getByRole("main")).toHaveAttribute("id", "maincontent");
  });
});
