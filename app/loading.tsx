export default function Loading() {
  return (
    <main
      className="flex min-h-screen items-center justify-center p-8"
      id="maincontent"
      tabIndex={-1}
    >
      {/* <output> is a live region: screen readers announce its text content. */}
      <output aria-busy="true" className="w-full max-w-2xl space-y-4">
        <div className="h-9 w-2/3 rounded-md bg-muted motion-safe:animate-pulse" />
        <div className="h-4 w-full rounded-md bg-muted motion-safe:animate-pulse" />
        <div className="h-4 w-5/6 rounded-md bg-muted motion-safe:animate-pulse" />
        <span className="sr-only">Loading…</span>
      </output>
    </main>
  );
}
