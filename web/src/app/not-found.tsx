import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-[760px] px-4 py-24 text-center">
      <h1 className="headline text-[44px]">Page not found</h1>
      <p className="mt-3 text-ink-2">There is no page at this address.</p>
      <div className="mt-6 flex justify-center gap-2">
        <Link className="btn btn-primary" href="/">
          Main page
        </Link>
        <Link className="btn" href="/graveyard">
          Graveyard
        </Link>
      </div>
    </main>
  );
}
