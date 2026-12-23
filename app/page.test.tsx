import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { APP_NAME } from "@/lib/constants";
import HomePage from "./page";

describe("HomePage", () => {
  it("should render the app name as the main heading", () => {
    render(<HomePage />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      APP_NAME,
    );
  });

  it("should render the skip link target", () => {
    render(<HomePage />);
    expect(screen.getByRole("main")).toHaveAttribute("id", "maincontent");
  });
});
