"use client";

/** Last-resort boundary for errors in the root layout itself (renders its own <html>). */
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ background: "#E6EEDF", color: "#16243A", fontFamily: "system-ui, sans-serif", textAlign: "center", padding: "96px 16px" }}>
        <h1 style={{ fontSize: 36, margin: 0 }}>Actuary could not load</h1>
        <p style={{ marginTop: 12 }}>Please try again.</p>
        <button onClick={() => reset()} style={{ marginTop: 20, padding: "8px 18px", border: "2px solid #16243A", background: "#16243A", color: "#E6EEDF", cursor: "pointer" }}>
          Try again
        </button>
      </body>
    </html>
  );
}
