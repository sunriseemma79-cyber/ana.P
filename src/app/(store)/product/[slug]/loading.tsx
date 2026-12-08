export default function Loading() {
  return (
    <div className="container-x pt-12 grid gap-10 lg:grid-cols-2 animate-pulse" aria-busy="true" aria-label="Loading">
      <div className="aspect-[4/5] bg-mist" />
      <div className="space-y-4 py-4">
        <div className="h-3 w-24 bg-mist" />
        <div className="h-10 w-3/4 bg-mist" />
        <div className="h-4 w-1/2 bg-mist" />
        <div className="h-24 w-full bg-mist mt-8" />
      </div>
    </div>
  );
}
