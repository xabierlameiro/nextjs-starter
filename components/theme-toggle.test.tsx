import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { ThemeToggle } from "@/components/theme-toggle";
import { useAppStore } from "@/store/use-app-store";

describe("ThemeToggle", () => {
  beforeEach(() => {
    useAppStore.setState({ theme: "system" });
  });

  it("should show the current theme", () => {
    useAppStore.setState({ theme: "dark" });
    render(<ThemeToggle />);
    expect(screen.getByLabelText("Theme")).toHaveValue("dark");
  });

  it("should store the selected theme", () => {
    render(<ThemeToggle />);
    fireEvent.change(screen.getByLabelText("Theme"), {
      target: { value: "light" },
    });
    expect(useAppStore.getState().theme).toBe("light");
  });
});
