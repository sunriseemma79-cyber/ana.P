import { formatKES } from "@/lib/utils";

/** Daily revenue, single series. Hover/focus a bar for its exact value; a table is provided for screen readers. */
export function SalesChart({ data }: { data: { date: string; label: string; total: number; orders: number }[] }) {
  const max = Math.max(1, ...data.map((d) => d.total));
  const step = niceStep(max / 3);
  const top = Math.ceil(max / step) * step;
  const ticks = [0, step, step * 2, step * 3].filter((t) => t <= top);
  return (
    <figure>
      <div className="relative h-56 pl-14">
        {ticks.map((t) => (
          <div key={t} className="absolute left-14 right-0 border-t border-line" style={{ bottom: `${(t / top) * 100}%` }}>
            <span className="absolute -left-14 -translate-y-1/2 w-12 text-right text-[10px] text-muted tabular-nums">
              {t >= 1000 ? `${Math.round(t / 1000)}k` : t}
            </span>
          </div>
        ))}
        <div className="absolute inset-0 left-14 flex items-end gap-[2px]">
          {data.map((d) => (
            <div key={d.date} className="group relative flex-1 h-full flex items-end" tabIndex={0} aria-label={`${d.label}: ${formatKES(d.total)}, ${d.orders} orders`}>
              <div className="absolute inset-x-[-1px] inset-y-0 group-hover:bg-ink/[0.04] group-focus:bg-ink/[0.04]" />
              <div
                className="relative w-full rounded-t-[4px] bg-[#d9732e]"
                style={{ height: d.total ? `max(2px, ${(d.total / top) * 100}%)` : 0 }}
              />
              <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 hidden -translate-x-1/2 whitespace-nowrap bg-ink px-3 py-2 text-[11px] text-white group-hover:block group-focus:block">
                <span className="block text-white/70">{d.label}</span>
                <span className="block font-medium tabular-nums">{formatKES(d.total)}</span>
                <span className="block text-white/70">{d.orders} {d.orders === 1 ? "order" : "orders"}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="mt-2 flex pl-14 text-[10px] text-muted">
        <span className="flex-1">{data[0]?.label}</span>
        <span className="flex-1 text-center">{data[Math.floor(data.length / 2)]?.label}</span>
        <span className="flex-1 text-right">{data[data.length - 1]?.label}</span>
      </div>
      <table className="sr-only">
        <caption>Daily revenue</caption>
        <thead><tr><th>Date</th><th>Revenue</th><th>Orders</th></tr></thead>
        <tbody>
          {data.map((d) => (
            <tr key={d.date}><td>{d.label}</td><td>{formatKES(d.total)}</td><td>{d.orders}</td></tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

function niceStep(raw: number) {
  const p = Math.pow(10, Math.floor(Math.log10(Math.max(raw, 1))));
  const n = raw / p;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p;
}
