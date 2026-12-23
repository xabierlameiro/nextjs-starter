import { act, fireEvent, render, screen } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { APP_LOCALE } from "@/lib/constants";
import GlobalError from "./global-error";

beforeEach(() => {
  vi.stubGlobal(
    "matchMedia",
    vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("GlobalError", () => {
  it("should render the critical error heading", async () => {
    await act(async () => {
      render(<GlobalError error={new Error("test")} reset={vi.fn()} />);
    });
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "Critical error",
    );
  });

  it("should call reset when the Try again button is clicked", async () => {
    const resetMock = vi.fn();
    await act(async () => {
      render(<GlobalError error={new Error("test")} reset={resetMock} />);
    });
    fireEvent.click(screen.getByRole("button", { name: /try again/i }));
    expect(resetMock).toHaveBeenCalledTimes(1);
  });

  it("should set the html lang attribute to APP_LOCALE", () => {
    const markup = renderToStaticMarkup(
      <GlobalError error={new Error("test")} reset={vi.fn()} />,
    );
    const doc = new DOMParser().parseFromString(markup, "text/html");
    expect(doc.documentElement.lang).toBe(APP_LOCALE);
  });
});
