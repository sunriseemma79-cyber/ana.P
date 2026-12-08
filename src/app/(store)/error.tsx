"use client";
import Link from "next/link";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="container-x py-32 text-center">
      <p className="eyebrow">Something went wrong</p>
      <h1 className="mt-3 font-serif text-4xl">We couldn&apos;t load this page.</h1>
      <p className="mt-3 text-muted">Please try again in a moment.</p>
      <div className="mt-8 flex justify-center gap-4">
        <button onClick={reset} className="btn-primary">Try again</button>
        <Link href="/" className="btn-outline">Go home</Link>
      </div>
    </div>
  );
}
