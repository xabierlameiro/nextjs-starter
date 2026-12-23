"use client";

import { type MouseEvent } from "react";

/**
 * Skip link that programmatically focuses the main content landmark.
 * Using explicit JS focus ensures cross-browser compatibility, including
 * WebKit/Safari which does not move focus to hash-link targets by default.
 */
export function SkipLink() {
  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    const main = document.querySelector<HTMLElement>("#maincontent");
    /* v8 ignore next */
    main?.focus();
  };

  return (
    <a
      className="sr-only focus-visible:not-sr-only focus-visible:absolute focus-visible:z-50 focus-visible:rounded focus-visible:bg-background focus-visible:px-4 focus-visible:py-2 focus-visible:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:focus-visible:outline-blue-400"
      href="#maincontent"
      onClick={handleClick}
    >
      Skip to main content
    </a>
  );
}
