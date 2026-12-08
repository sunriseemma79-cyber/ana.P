import { cn } from "@/lib/utils";

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: React.ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-serif text-3xl sm:text-4xl">{title}</h1>
        {subtitle ? <p className="mt-2 text-[14px] text-muted">{subtitle}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-3">{actions}</div> : null}
    </div>
  );
}

export function Card({ children, className, title, actions }: { children: React.ReactNode; className?: string; title?: string; actions?: React.ReactNode }) {
  return (
    <section className={cn("bg-white border border-line", className)}>
      {title ? (
        <div className="flex items-center justify-between gap-4 border-b border-line px-5 py-4">
          <h2 className="text-[13px] font-semibold uppercase tracking-[0.12em]">{title}</h2>
          {actions}
        </div>
      ) : null}
      <div className="p-5">{children}</div>
    </section>
  );
}

const BADGE: Record<string, string> = {
  pending: "bg-[#fff4e5] text-[#8a4b00]",
  processing: "bg-baby-light text-[#1d4f6b]",
  dispatched: "bg-[#ede9fe] text-[#4c2b99]",
  delivered: "bg-[#eef7f0] text-[#245c30]",
  cancelled: "bg-mist text-muted",
  paid: "bg-[#eef7f0] text-[#245c30]",
  failed: "bg-red-50 text-red-800",
  refunded: "bg-mist text-muted",
  active: "bg-[#eef7f0] text-[#245c30]",
  scheduled: "bg-baby-light text-[#1d4f6b]",
  expired: "bg-mist text-muted",
  inactive: "bg-mist text-muted",
  hidden: "bg-mist text-muted",
  low: "bg-[#fff4e5] text-[#8a4b00]",
  out: "bg-red-50 text-red-800",
};

export function Badge({ status, children }: { status: string; children?: React.ReactNode }) {
  return (
    <span className={cn("inline-flex items-center px-2 py-0.5 text-[11px] font-medium capitalize whitespace-nowrap", BADGE[status] ?? "bg-mist text-ink")}>
      {children ?? status}
    </span>
  );
}

export function Table({ children }: { children: React.ReactNode }) {
  return (
    <div className="overflow-x-auto bg-white border border-line">
      <table className="w-full text-[13px] [&_th]:text-left [&_th]:font-medium [&_th]:text-muted [&_th]:uppercase [&_th]:text-[11px] [&_th]:tracking-[0.08em] [&_th]:px-4 [&_th]:py-3 [&_th]:border-b [&_th]:border-line [&_th]:bg-mist/60 [&_td]:px-4 [&_td]:py-3 [&_td]:border-b [&_td]:border-line [&_tr:last-child_td]:border-b-0 [&_td]:align-middle">
        {children}
      </table>
    </div>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <div className="border border-dashed border-line bg-white px-6 py-14 text-center text-muted text-[14px]">{children}</div>;
}
