import type { AxeOptions } from "axe-playwright/dist/types";
import { expect, test } from "@playwright/test";
import { checkA11y, injectAxe } from "axe-playwright";
import { APP_NAME } from "@/lib/constants";

const AXE_WCAG22_OPTIONS: AxeOptions = {
  axeOptions: {
    runOnly: {
      type: "tag",
      values: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"],
    },
  },
};

test.describe("Home page", () => {
  test("should render the heading and pass basic accessibility checks", async ({
    page,
  }) => {
    await page.goto("/");

    await expect(page).toHaveTitle(APP_NAME);

    const heading = page.getByRole("heading", { level: 1 });
    await expect(heading).toBeVisible();

    const main = page.getByRole("main");
    await expect(main).toBeVisible();
  });

  test("should expose a keyboard-focusable skip link", async ({ page }) => {
    await page.goto("/");

    const skipLink = page.getByRole("link", { name: /skip to main content/i });
    await skipLink.focus();
    await expect(skipLink).toBeFocused();
    await expect(skipLink).toHaveAttribute("href", "#maincontent");
  });

  test("should pass WCAG 2.2 AA axe-core audit @a11y", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveURL("/");
    await injectAxe(page);
    await checkA11y(page, undefined, AXE_WCAG22_OPTIONS);
  });
});

test.describe("API health endpoint", () => {
  test("should return 200 with status ok", async ({ request }) => {
    const response = await request.get("/api/health");
    expect(response.status()).toBe(200);
    const body = (await response.json()) as { status: string };
    expect(body.status).toBe("ok");
  });
});

test.describe("Web app manifest", () => {
  test("should list icons that exist at the declared size", async ({
    page,
    request,
  }) => {
    await page.goto("/");
    const href = await page
      .locator('link[rel="manifest"]')
      .getAttribute("href");
    const response = await request.get(href ?? "");
    expect(response.status()).toBe(200);

    const { icons } = (await response.json()) as {
      icons: { sizes: string; src: string }[];
    };
    expect(icons.map(({ sizes }) => sizes)).toContain("512x512");

    for (const { src, sizes } of icons) {
      const icon = await request.get(src);
      expect(icon.headers()["content-type"]).toBe("image/png");
      // A PNG stores its width and height as 32-bit integers at bytes 16 and 20.
      const png = await icon.body();
      expect(`${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`).toBe(sizes);
    }
  });
});

// example:tests:start
test.describe("Cache example", () => {
  test("should show a new timestamp after refreshing", async ({ page }) => {
    await page.goto("/examples/use-cache");
    await page.waitForLoadState("networkidle");
    const timestamp = page.locator("time");
    const before = await timestamp.textContent();

    await page.getByRole("button", { name: "Refresh snapshot" }).click();

    await expect(timestamp).not.toHaveText(before ?? "");
  });

  test("should navigate from the home page without a full reload", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    await page.evaluate(() => {
      Object.assign(globalThis, { __sameDocument: true });
    });

    await page.getByRole("link", { name: "See the caching example" }).click();
    await expect(page.locator("time")).toBeVisible();

    const isSameDocument = await page.evaluate(
      () => "__sameDocument" in globalThis,
    );
    expect(isSameDocument).toBe(true);
    expect(errors).toEqual([]);
  });
});

test.describe("Form example", () => {
  test("should show server errors, keep the input, then accept it", async ({
    page,
  }) => {
    await page.goto("/examples/contact-form");
    await page.getByLabel("Name").fill("Ana");
    await page.getByLabel("Email").fill("ana");
    await page.getByLabel("Message").fill("Hello from the browser.");
    await page.getByRole("button", { name: "Send message" }).click();

    await expect(page.getByText("Check the highlighted fields.")).toBeVisible();
    await expect(page.getByLabel("Email")).toHaveValue("ana");
    await expect(page.getByLabel("Email")).toBeFocused();
    await injectAxe(page);
    await checkA11y(page);

    await page.getByLabel("Email").fill("ana@example.com");
    await page.getByRole("button", { name: "Send message" }).click();
    await expect(page.getByText("Thanks, Ana.")).toBeVisible();
    await expect(page.getByLabel("Name")).toHaveValue("");
  });
});
// example:tests:end

test.describe("404 page", () => {
  test("should render the not-found page for unknown routes", async ({
    page,
  }) => {
    await page.goto("/this-route-does-not-exist-xyz");

    const heading = page.getByRole("heading", { level: 1 });
    await expect(heading).toBeVisible();

    const main = page.getByRole("main");
    await expect(main).toBeVisible();
  });

  test("should pass WCAG 2.2 AA axe-core audit @a11y", async ({ page }) => {
    await page.goto("/this-route-does-not-exist-xyz");
    await expect(page).toHaveURL("/this-route-does-not-exist-xyz");
    await injectAxe(page);
    await checkA11y(page, undefined, AXE_WCAG22_OPTIONS);
  });
});

test.describe("Security headers", () => {
  test("should serve a Content-Security-Policy without a nonce or script hash", async ({
    page,
  }) => {
    const response = await page.goto("/");
    if (!response)
      throw new Error("Expected navigation response from page.goto('/')");
    const cspHeader = response.headers()["content-security-policy"];
    expect(cspHeader).toBeDefined();
    const scriptSrc = /script-src [^;]*/.exec(cspHeader ?? "")?.[0] ?? "";
    // Either a nonce or a hash makes browsers ignore 'unsafe-inline', which blocks
    // Next's inline RSC payload scripts and leaves React unhydrated. See lib/csp.ts.
    expect(scriptSrc).not.toContain("nonce-");
    expect(scriptSrc).not.toMatch(/'sha\d{3}-/);
    expect(cspHeader).toContain("object-src 'none'");
    expect(cspHeader).toContain("frame-ancestors 'none'");
  });

  test("should not report CSP violations while loading the page", async ({
    page,
  }) => {
    // The assertion the previous suite was missing: the old policy declared a nonce
    // that reached no script tag, and header-shape assertions could not detect it.
    // The listener is installed via addInitScript so it is registered before any page
    // script runs — CSP violations fire too early for a listener added after goto().
    await page.addInitScript(() => {
      const collected: string[] = [];
      Object.defineProperty(globalThis, "__cspViolations", {
        value: collected,
        writable: false,
      });
      document.addEventListener("securitypolicyviolation", (event) => {
        collected.push(`${event.violatedDirective}: ${event.blockedURI}`);
      });
    });

    await page.goto("/");
    await page.waitForLoadState("networkidle");

    const violations = await page.evaluate(
      () =>
        (globalThis as unknown as { __cspViolations: string[] })
          .__cspViolations,
    );
    expect(violations).toEqual([]);
  });

  test("should block HTML and foreign script URLs in DOM sinks", async ({
    page,
  }) => {
    await page.goto("/");
    const isBlocked = await page.evaluate(() => {
      const throws = (assign: () => void) => {
        try {
          assign();
          return false;
        } catch {
          return true;
        }
      };
      return {
        html: throws(() => {
          document.createElement("div").innerHTML = "<img src=x>";
        }),
        foreignScript: throws(() => {
          document.createElement("script").src = "https://example.com/x.js";
        }),
        ownScript: throws(() => {
          document.createElement("script").src = "/api/health";
        }),
      };
    });
    expect(isBlocked).toEqual({
      html: true,
      foreignScript: true,
      ownScript: true,
    });
  });

  test("should hydrate React on the home page", async ({ page }) => {
    // A CSP that blocks Next's inline RSC payload leaves the page as dead server HTML:
    // it looks correct in a screenshot but no React fiber is ever attached.
    await page.goto("/");
    await page.waitForLoadState("networkidle");

    const hasFiber = await page.evaluate(() =>
      Array.from(document.querySelectorAll("body *")).some((node) =>
        Object.keys(node).some((key) => key.startsWith("__reactFiber")),
      ),
    );
    expect(hasFiber).toBe(true);
  });
});
