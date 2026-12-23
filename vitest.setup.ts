import { cleanup } from "@testing-library/react";
import { afterEach, beforeEach, vi } from "vitest";
import "@testing-library/jest-dom/vitest";

vi.mock("server-only", () => ({}));

// Node 25 defines a global `localStorage` without setItem/getItem, which hides the one
// from jsdom and breaks Zustand persist. This puts a working Storage back in that case.
function createMemoryStorage(): Storage {
  const entries = new Map<string, string>();

  return {
    get length() {
      return entries.size;
    },
    clear: () => entries.clear(),
    getItem: (key: string) => entries.get(key) ?? null,
    key: (index: number) => [...entries.keys()][index] ?? null,
    removeItem: (key: string) => {
      entries.delete(key);
    },
    setItem: (key: string, value: string) => {
      entries.set(key, String(value));
    },
  };
}

for (const name of ["localStorage", "sessionStorage"] as const) {
  const ambient = (globalThis as Record<string, unknown>)[name] as
    Storage | undefined;
  if (typeof ambient?.setItem !== "function")
    vi.stubGlobal(name, createMemoryStorage());
}

// Prevent accidental real network requests in tests.
// Tests that need fetch must mock it explicitly with vi.spyOn(globalThis, 'fetch').
vi.stubGlobal(
  "fetch",
  vi.fn().mockImplementation((): never => {
    throw new Error(
      "fetch() is disabled in tests — mock network calls with vi.spyOn(globalThis, 'fetch').mockResolvedValue(...)",
    );
  }),
);

// Ensure DOM cleanup happens after every test that uses @testing-library/react.
// Required when globals: true is not set in vitest.config.ts.
afterEach(cleanup);

// Suppress known React / jsdom console noise that does not signal real failures.
// Each pattern has a comment explaining why it is expected.
// Unknown messages are forwarded to the original handler so real bugs remain visible.
const SUPPRESSED_CONSOLE_ERRORS: RegExp[] = [
  // React 19: useActionState action dispatched outside startTransition in jsdom.
  // This is a testing-environment limitation — the component works correctly at runtime.
  /An async function with useActionState was called outside of a transition/,
  // React dev-mode error-boundary diagnostic messages emitted after a caught render error.
  /The above error occurred in/,
  /Consider adding an error boundary/,
  // jsdom/React HTML-nesting violation: GlobalError renders <html> but render() mounts
  // into a <div> container by default. Not a real bug — the component is correct at runtime.
  /cannot be a child of/,
];

const originalConsoleError = console.error.bind(console);

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation((...args: unknown[]) => {
    // Normalise the first argument to a string so pattern matching works uniformly.
    // When args[0] is an Error the component is doing console.error(error) in an
    // error-handling hook (e.g. GlobalError's useEffect) — extract the message.
    let message = "";
    if (typeof args[0] === "string") {
      message = args[0];
    } else if (args[0] instanceof Error) {
      ({ message } = args[0]);
    }
    if (SUPPRESSED_CONSOLE_ERRORS.some((pattern) => pattern.test(message)))
      return;
    // Suppress bare Error objects logged by error-boundary components in tests.
    // Components like GlobalError intentionally call console.error(error) in
    // useEffect so the error appears in browser DevTools — that's correct runtime
    // behaviour, but it's noise when the same component is rendered in jsdom.
    // Tests that need to assert on console.error calls can spy directly.
    if (args[0] instanceof Error) return;
    originalConsoleError(...args);
  });
});

// Restore all spies after each test so individual tests can still assert on console.error.
afterEach(() => {
  vi.restoreAllMocks();
});
