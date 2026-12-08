"use client";

import Link from "next/link";

/** Route-level error boundary: keeps the header and footer, offers a retry instead of a blank page. */
export default function RouteError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="mx-auto max-w-[760px] px-4 py-24 text-center">
      <h1 className="headline text-[44px]">Something went wrong</h1>
      <p className="mt-3 text-ink-2">This part of the page failed to render. The data bundles and the rest of the site are unaffected.</p>
      <div className="mt-6 flex justify-center gap-2">
        <button className="btn btn-primary" onClick={() => reset()}>
          Try again
        </button>
        <Link className="btn" href="/">
          Main page
        </Link>
      </div>
    </main>
  );
}
