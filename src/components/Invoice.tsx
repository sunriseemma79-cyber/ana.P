import type { schema } from "@/db";
import type { SiteSettings } from "@/lib/settings";
import { formatDate, formatKES } from "@/lib/utils";

type Order = typeof schema.orders.$inferSelect & {
  items: (typeof schema.orderItems.$inferSelect)[];
  payments: (typeof schema.payments.$inferSelect)[];
};

const METHOD = { mpesa: "M-Pesa", card: "Card", cod: "Cash on delivery", test: "Test payment" } as const;

export const invoiceNumber = (reference: string) => `INV-${reference.replace(/^ANN-/, "")}`;

/* Matches the website: charcoal text, orange accents, baby-blue and peach tints, a light blush touch. */
const ACCENT = "text-[#d9732e]";
const LABEL = `text-[10px] uppercase tracking-[0.18em] ${ACCENT}`;
const LINE = "border-[#f1d9c6]";

function stamp(o: Order) {
  if (o.paymentStatus === "refunded") return { text: "Refunded", cls: "border-[#b5b5b5] text-[#6b6b6b]" };
  if (o.status === "cancelled") return { text: "Cancelled", cls: "border-[#b5b5b5] text-[#6b6b6b]" };
  if (o.paymentStatus === "paid") return { text: "Paid", cls: "border-[#4f9cc4] text-[#2f7fa8]" };
  if (o.paymentMethod === "cod") return { text: "Pay on delivery", cls: "border-[#f28c45] text-[#d9732e]" };
  return { text: "Unpaid", cls: "border-[#c0392b] text-[#c0392b]" };
}

type Pt = [number, number];

/** A smooth tapered shape along a quadratic curve (p0 → p2, bending towards p1), w0 wide at the base and w1 at the rounded tip. */
function taper(p0: Pt, p1: Pt, p2: Pt, w0: number, w1: number, n = 14) {
  const left: Pt[] = [];
  const right: Pt[] = [];
  for (let k = 0; k <= n; k++) {
    const t = k / n;
    const u = 1 - t;
    const x = u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0];
    const y = u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1];
    const dx = 2 * u * (p1[0] - p0[0]) + 2 * t * (p2[0] - p1[0]);
    const dy = 2 * u * (p1[1] - p0[1]) + 2 * t * (p2[1] - p1[1]);
    const len = Math.hypot(dx, dy) || 1;
    const w = (w0 + (w1 - w0) * t) / 2;
    left.push([x - (dy / len) * w, y + (dx / len) * w]);
    right.push([x + (dy / len) * w, y - (dx / len) * w]);
  }
  const f = (q: Pt) => `${q[0].toFixed(2)} ${q[1].toFixed(2)}`;
  const tipR = w1 / 2;
  return `M${f(left[0])} ${left.slice(1).map((q) => `L${f(q)}`).join(" ")} A${tipR} ${tipR} 0 0 0 ${f(right[n])} ${right.slice(0, n).reverse().map((q) => `L${f(q)}`).join(" ")} Z`;
}

/** Where along a curve a fingernail sits, and which way it points. */
function nailAt(p1: Pt, p2: Pt): { x: number; y: number; deg: number } {
  const deg = (Math.atan2(p2[1] - p1[1], p2[0] - p1[0]) * 180) / Math.PI;
  const r = Math.PI / 180;
  return { x: p2[0] - Math.cos(deg * r) * 1.6, y: p2[1] - Math.sin(deg * r) * 1.6, deg };
}

type HandProps = { bx: number; by: number; side: 1 | -1; arm: Pt; skin: string; edge: string; nail: string };

/**
 * A slender hand cradling a bottle from below, drawn in local units around the bottle's base centre
 * (bx, by): forearm, palm under the base, thumb along one side and four tapered fingers curling up the other.
 * `arm` is where the forearm leaves the picture, relative to the base centre (before mirroring).
 */
function Hand({ bx, by, side, arm, skin, edge, nail }: HandProps) {
  const fingers: { p0: Pt; p1: Pt; p2: Pt; w0: number; w1: number }[] = [
    { p0: [5, 8], p1: [13, 8], p2: [13.5, 1], w0: 4.2, w1: 3.2 },
    { p0: [5, 5], p1: [14.5, 4.5], p2: [13.8, -5], w0: 4.6, w1: 3.4 },
    { p0: [4.5, 2], p1: [15, 0.5], p2: [13.2, -11], w0: 4.8, w1: 3.5 },
    { p0: [3, -0.5], p1: [13.5, -3.5], p2: [11.6, -16], w0: 4.6, w1: 3.4 },
  ];
  const thumb = { p0: [-6, 3] as Pt, p1: [-14, 0] as Pt, p2: [-12, -13] as Pt };
  const armCtrl: Pt = [arm[0] * 0.35 - 3, arm[1] * 0.45];
  return (
    <g transform={`translate(${bx} ${by}) scale(${side} 1)`} stroke={edge} strokeWidth="0.55" strokeLinejoin="round">
      {/* forearm, wrist slimmer than the arm */}
      <path d={taper([-1, 6], armCtrl, arm, 11, 15)} fill={skin} />
      {/* palm under the bottle */}
      <path d="M-12 0 C-11 -2 11 -2 12 0 C13 6 8 10 0 10.5 C-8 10.5 -13 6 -12 0 Z" fill={skin} />
      {/* thumb */}
      <path d={taper(thumb.p0, thumb.p1, thumb.p2, 5.6, 3.6)} fill={skin} />
      {(() => {
        const n = nailAt(thumb.p1, thumb.p2);
        return <ellipse cx={n.x} cy={n.y} rx="1.6" ry="1.2" fill={nail} stroke="none" transform={`rotate(${n.deg} ${n.x} ${n.y})`} />;
      })()}
      {/* fingers, back to front */}
      {fingers.map((g, k) => {
        const n = nailAt(g.p1, g.p2);
        return (
          <g key={k}>
            <path d={taper(g.p0, g.p1, g.p2, g.w0, g.w1)} fill={skin} />
            <ellipse cx={n.x} cy={n.y} rx="1.5" ry={g.w1 * 0.36} fill={nail} stroke="none" transform={`rotate(${n.deg} ${n.x} ${n.y})`} />
          </g>
        );
      })}
    </g>
  );
}

/** Three illustrated bottles held by hands: a square amber flacon, a blush bottle with a silver bow, and a black bottle with a rose-gold medallion. */
function Bottles({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 235 150" className={className} aria-hidden fill="none" strokeLinejoin="round" strokeLinecap="round">
      <defs>
        <linearGradient id="inv-amber" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stopColor="#f6c35a" /><stop offset="1" stopColor="#d98a1c" /></linearGradient>
        <linearGradient id="inv-blush" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stopColor="#fbe1e6" /><stop offset="1" stopColor="#f1bfca" /></linearGradient>
        <linearGradient id="inv-medal" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stopColor="#f7cdb8" /><stop offset="1" stopColor="#e39a85" /></linearGradient>
        <linearGradient id="inv-silver" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#f4f6f8" /><stop offset="1" stopColor="#bcc5cc" /></linearGradient>
        <linearGradient id="inv-fade-g" x1="0" x2="0" y1="0" y2="1"><stop offset="0.72" stopColor="#fff" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
        <mask id="inv-fade" maskUnits="userSpaceOnUse" x="0" y="0" width="235" height="150"><rect width="235" height="150" fill="url(#inv-fade-g)" /></mask>
      </defs>
      <g mask="url(#inv-fade)">
        <g transform="translate(27.6 8.3) scale(0.62)">
      {/* 1 · square amber flacon with faceted glass stopper */}
      <path d="M18 7h20l3 4v10l-3 3H18l-3-3V11z" fill="#eef5f9" stroke="#a9b8c2" strokeWidth="1.1" />
      <path d="M21 10h14M18 15h20" stroke="#ffffff" strokeWidth="1.2" />
      <rect x="21" y="24" width="14" height="6" rx="1" fill="#d9c391" stroke="#a88a4f" strokeWidth="0.9" />
      <rect x="9" y="30" width="38" height="76" rx="3" fill="url(#inv-amber)" stroke="#a9681a" strokeWidth="1.2" />
      <rect x="12" y="33" width="32" height="70" rx="2" stroke="#ffe7b0" strokeOpacity="0.7" strokeWidth="1" />
      <rect x="17" y="46" width="22" height="25" rx="0.5" fill="#fffdf7" stroke="#d6c5a1" strokeWidth="0.8" />
      <path d="M22 53h12M24 58h8M22 65h12" stroke="#3a3a3a" strokeWidth="1" />
      <path d="M14 38v40" stroke="#fff3d6" strokeOpacity="0.8" strokeWidth="2" />

        </g>
        <Hand bx={45} by={74} side={1} arm={[-46, 80]} skin="#6b3f26" edge="#4a2a17" nail="#a9d6ed" />
        <g transform="translate(68.2 34.3) scale(0.62)">
      {/* 2 · blush bottle with a silver bow */}
      <rect x="77" y="14" width="13" height="17" rx="2" fill="#f3f8fb" stroke="#b5c2cb" strokeWidth="1" />
      <rect x="79.5" y="31" width="8" height="7" fill="url(#inv-silver)" stroke="#9aa6ae" strokeWidth="0.9" />
      <path d="M83.5 39 L67 31 Q64 38 69 46 Z" fill="url(#inv-silver)" stroke="#97a3ab" strokeWidth="1" />
      <path d="M83.5 39 L100 31 Q103 38 98 46 Z" fill="url(#inv-silver)" stroke="#97a3ab" strokeWidth="1" />
      <path d="M81 40l-5 9M86 40l5 9" stroke="#97a3ab" strokeWidth="1.1" />
      <circle cx="83.5" cy="39" r="3.2" fill="#f4f6f8" stroke="#97a3ab" strokeWidth="1" />
      <rect x="60" y="46" width="47" height="60" rx="8" fill="url(#inv-blush)" stroke="#d6a3b0" strokeWidth="1.2" />
      <rect x="64" y="50" width="39" height="52" rx="5" stroke="#ffffff" strokeOpacity="0.75" strokeWidth="1" />
      <rect x="69" y="66" width="29" height="16" rx="0.5" fill="#ffffff" stroke="#c9a7b0" strokeWidth="0.8" />
      <path d="M74 72h19M77 77h13" stroke="#5a4a4f" strokeWidth="0.9" />

        </g>
        <Hand bx={120} by={100} side={-1} arm={[-50, 56]} skin="#c98f6b" edge="#9f6c4c" nail="#ecc9bd" />
        <g transform="translate(118.2 18.3) scale(0.62)">
      {/* 3 · black bottle, glitter finish, rose-gold medallion */}
      <path d="M129 27a11 11 0 0 1 22 0v6h-22z" fill="#1d1d21" />
      <path d="M133 22a8 6 0 0 1 6-3" stroke="#55555d" strokeWidth="1.2" />
      <rect x="131" y="33" width="18" height="5" rx="1" fill="#caa56b" />
      <rect x="134" y="38" width="12" height="5" fill="#2a2a2f" />
      <rect x="119" y="43" width="42" height="63" rx="3" fill="#232328" stroke="#0f0f12" strokeWidth="1.2" />
      <g fill="#6d6d78">
        <circle cx="124" cy="49" r="0.9" /><circle cx="131" cy="53" r="0.7" /><circle cx="152" cy="48" r="0.9" /><circle cx="157" cy="56" r="0.7" />
        <circle cx="125" cy="92" r="0.8" /><circle cx="132" cy="99" r="0.9" /><circle cx="150" cy="96" r="0.7" /><circle cx="156" cy="88" r="0.9" />
        <circle cx="123" cy="70" r="0.7" /><circle cx="158" cy="74" r="0.8" />
      </g>
      <circle cx="140" cy="73" r="13" fill="url(#inv-medal)" stroke="#caa56b" strokeWidth="1.4" />
      <path d="M133 70h14M135 75h10" stroke="#3a2a28" strokeWidth="1" />

        </g>
        <Hand bx={205} by={84} side={1} arm={[-6, 72]} skin="#f1cfb6" edge="#cfa487" nail="#a77d8c" />
      </g>
      {/* sparkles in the site's orange and baby blue */}
      <path d="M84 14v8M80 18h8" stroke="#f28c45" strokeWidth="1.3" />
      <path d="M168 30v6M165 33h6" stroke="#a9d6ed" strokeWidth="1.3" />
      <path d="M14 30v5M11.5 32.5h5" stroke="#f28c45" strokeWidth="1.1" />
    </svg>
  );
}

/** A small amber flacon used when an ordered perfume has no photo. */
function BottleIcon() {
  return (
    <svg viewBox="0 0 24 32" className="h-[62%] w-[62%]" aria-hidden fill="none">
      <rect x="8" y="2" width="8" height="5" rx="1" fill="#eef5f9" stroke="#a9b8c2" strokeWidth="0.9" />
      <rect x="9.5" y="7" width="5" height="3" fill="#d9c391" />
      <rect x="4" y="10" width="16" height="20" rx="1.5" fill="#f2b549" stroke="#a9681a" strokeWidth="0.9" />
      <rect x="8" y="15" width="8" height="8" fill="#fffdf7" />
    </svg>
  );
}

/** A printable A4 invoice framed in baby-blue stripes. Prices already include VAT where it applies. */
export function Invoice({ o, s }: { o: Order; s: SiteSettings }) {
  const st = stamp(o);
  const paidPayment = o.payments.find((p) => p.status === "paid");
  const vat = s.invoice.vatRegistered ? Math.round((o.total * 16) / 116) : 0;
  return (
    <article
      className="invoice mx-auto w-full max-w-[210mm] min-h-[297mm] p-[8mm] bg-[#d4ebf7] text-[13px] leading-relaxed text-[#3a3a3a] shadow-[0_10px_40px_-14px_rgba(36,36,36,0.3)] print:shadow-none"
      style={{ backgroundImage: "repeating-linear-gradient(90deg, #d4ebf7 0 16px, #ffffff 16px 32px)" }}
    >
      <div className="relative flex min-h-[281mm] flex-col overflow-hidden rounded-[10px] bg-[#fffcf9] p-[10mm] shadow-[0_2px_18px_rgba(36,36,36,0.08)] ring-1 ring-[#f1d9c6]">
        <div aria-hidden className="pointer-events-none absolute inset-[4mm] rounded-[6px] border border-dashed border-[#f3cdb3]" />

        <header className="relative flex items-start justify-between gap-6">
          <div>
            <p className="font-serif text-[44px] leading-none text-ink">
              Anné<span className="text-orange">.</span>
            </p>
            <p className={`mt-1 text-[10px] uppercase tracking-[0.32em] ${ACCENT}`}>Fine fragrances</p>
            <div className="mt-4 text-[12px] text-[#555] space-y-0.5">
              {s.invoice.businessName && s.invoice.businessName !== "Anné" ? <p className="font-medium text-ink">{s.invoice.businessName}</p> : null}
              <p>{s.contact.address}</p>
              <p>{s.contact.phone} · {s.contact.email}</p>
              {s.invoice.kraPin ? <p>KRA PIN: {s.invoice.kraPin}</p> : null}
            </div>
          </div>
          <div className="text-right">
            <h1 className="font-serif text-[32px] leading-none text-ink">Invoice</h1>
            <dl className="mt-4 text-[12px] grid grid-cols-[auto_auto] gap-x-4 gap-y-0.5 justify-end">
              <dt className={ACCENT}>Invoice no.</dt><dd className="font-medium">{invoiceNumber(o.reference)}</dd>
              <dt className={ACCENT}>Order</dt><dd>{o.reference}</dd>
              <dt className={ACCENT}>Date</dt><dd>{formatDate(o.createdAt)}</dd>
              {o.paidAt ? <><dt className={ACCENT}>Paid</dt><dd>{formatDate(o.paidAt)}</dd></> : null}
            </dl>
            <span className={`mt-4 inline-block rounded-full border-[1.5px] bg-white px-4 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] ${st.cls}`}>{st.text}</span>
          </div>
        </header>

        <section className="relative mt-6 grid grid-cols-2 gap-4">
          <div className="rounded-[8px] bg-[#eef7fc] px-5 py-4">
            <p className={LABEL}>Billed to</p>
            <p className="mt-2 font-medium text-ink">{o.customerName}</p>
            <p>+{o.phone}</p>
            <p className="break-all">{o.email}</p>
          </div>
          <div className="rounded-[8px] bg-[#fff3ea] px-5 py-4">
            <p className={LABEL}>Deliver to</p>
            <p className="mt-2">{o.addressLine}</p>
            <p>{[o.city, o.county].filter(Boolean).join(", ")}</p>
            {o.deliveryInstructions ? <p className="mt-1 text-[12px] text-[#6b6b6b]">“{o.deliveryInstructions}”</p> : null}
          </div>
        </section>

        <table className="relative mt-6 w-full border-collapse text-[13px]">
          <thead>
            <tr className={`border-b-[1.5px] border-ink text-left ${LABEL}`}>
              <th className="py-2 font-medium" colSpan={2}>Perfume</th>
              <th className="py-2 font-medium text-center w-14">Qty</th>
              <th className="py-2 font-medium text-right w-28">Unit price</th>
              <th className="py-2 font-medium text-right w-28">Amount</th>
            </tr>
          </thead>
          <tbody>
            {o.items.map((i) => (
              <tr key={i.id} className={`border-b ${LINE} align-middle`}>
                <td className="w-[15mm] py-3 pr-3">
                  <span className="flex h-[17mm] w-[13mm] items-center justify-center overflow-hidden rounded-[6px] bg-mist ring-1 ring-[#ececec]">
                    {/* eslint-disable-next-line @next/next/no-img-element -- plain img prints reliably */}
                    {i.imageUrl ? <img src={i.imageUrl} alt="" className="h-full w-full object-cover" /> : <BottleIcon />}
                  </span>
                </td>
                <td className="py-3">
                  <span className="block text-[10px] uppercase tracking-[0.16em] text-[#8a8a8a]">{i.brandName}</span>
                  <span className="font-medium text-[14px] text-ink">{i.productName}</span>
                  <span className="block text-[12px] text-[#6b6b6b]">{i.sizeMl}ml{i.originalUnitPrice > i.unitPrice ? ` · was ${formatKES(i.originalUnitPrice)}` : ""}</span>
                </td>
                <td className="py-3 text-center tabular-nums">{i.quantity}</td>
                <td className="py-3 text-right tabular-nums">{formatKES(i.unitPrice)}</td>
                <td className="py-3 text-right tabular-nums">{formatKES(i.lineTotal)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <section className="relative mt-6 flex justify-between gap-8">
          <div className="text-[12px] max-w-[85mm]">
            <p className={LABEL}>Payment</p>
            <p className="mt-2 font-medium text-ink">{METHOD[o.paymentMethod]}</p>
            {paidPayment?.receipt ? <p>Receipt: <span className="font-mono">{paidPayment.receipt}</span></p> : null}
            {o.paymentStatus !== "paid" && o.paymentMethod === "cod" && o.status !== "cancelled" ? <p>Amount due on delivery: <strong className="text-ink">{formatKES(o.total)}</strong> (cash or M-Pesa).</p> : null}
          </div>
          <dl className="w-[76mm] space-y-1.5 tabular-nums">
            <div className="flex justify-between"><dt className="text-[#6b6b6b]">Subtotal</dt><dd>{formatKES(o.subtotal)}</dd></div>
            {o.savings ? <div className="flex justify-between text-[12px] text-[#6b6b6b]"><dt>You saved (offers)</dt><dd>{formatKES(o.savings)}</dd></div> : null}
            {o.codeDiscount ? <div className="flex justify-between"><dt className="text-[#6b6b6b]">Discount ({o.discountCode})</dt><dd>− {formatKES(o.codeDiscount)}</dd></div> : null}
            <div className="flex justify-between"><dt className="text-[#6b6b6b]">Delivery</dt><dd>{o.shippingFee ? formatKES(o.shippingFee) : "Free"}</dd></div>
            <div className="mt-2 flex justify-between rounded-[8px] bg-[#fff3ea] px-4 py-2.5 text-[17px] font-semibold text-ink ring-1 ring-[#f6d3b8]"><dt>Total (KES)</dt><dd className="text-[#d9732e]">{formatKES(o.total)}</dd></div>
            {vat ? <div className="flex justify-between text-[12px] text-[#6b6b6b]"><dt>Includes VAT at 16%</dt><dd>{formatKES(vat)}</dd></div> : <p className="text-[11px] text-[#8a8a8a] text-right">All prices are in Kenyan Shillings.</p>}
          </dl>
        </section>

        <footer className="relative mt-auto pt-3">
          <div className="flex items-end justify-between gap-6">
            {/* eslint-disable-next-line @next/next/no-img-element -- plain img prints reliably */}
            <img src="/brand/invoice-envelope.jpg" alt="Thank you for shopping with Anné" className="w-[33mm] shrink-0 -rotate-3 rounded-[6px] shadow-[0_8px_22px_-8px_rgba(36,36,36,0.35)] ring-4 ring-white" />
            <p className="mb-[10mm] flex-1 text-center font-serif italic text-[22px] leading-snug text-ink">With love,<br />from Anné<span className="text-orange">.</span></p>
            <Bottles className="h-[37mm] w-auto shrink-0" />
          </div>
          <div className={`mt-4 border-t ${LINE} pt-3 text-center text-[11px] text-[#6b6b6b] space-y-1`}>
            {s.invoice.footer ? <p>{s.invoice.footer}</p> : null}
            <p>Returns and refunds: see our Returns &amp; Refund policies on our website.</p>
          </div>
        </footer>
      </div>
    </article>
  );
}
