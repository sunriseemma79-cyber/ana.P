import Link from "next/link";

export default function NotFound() {
  return (
    <div className="container-x py-32 text-center">
      <p className="eyebrow">404</p>
      <h1 className="mt-3 font-serif text-4xl">This page has evaporated.</h1>
      <p className="mt-3 text-muted">The fragrance or page you are looking for is no longer here.</p>
      <Link href="/shop" className="btn-primary mt-8">Continue shopping</Link>
    </div>
  );
}
