export default function Loading() {
  return (
    <div className="container-x pt-12 animate-pulse" aria-busy="true" aria-label="Loading">
      <div className="h-10 w-64 bg-mist mb-10" />
      <div className="grid grid-cols-2 gap-6 md:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i}>
            <div className="aspect-[4/5] bg-mist" />
            <div className="mt-4 h-3 w-20 bg-mist" />
            <div className="mt-2 h-5 w-32 bg-mist" />
          </div>
        ))}
      </div>
    </div>
  );
}
