import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getSettings, POLICY_KEYS, POLICY_TITLES, type PolicyKey } from "@/lib/settings";
import { fillPolicy, policyVars } from "@/lib/policies";

type P = Promise<{ slug: string }>;
const isKey = (s: string): s is PolicyKey => (POLICY_KEYS as readonly string[]).includes(s);

const DESCRIPTIONS: Record<PolicyKey, string> = {
  shipping: "Delivery times, fees and how delivery works for Anné orders across Kenya.",
  returns: "What can be returned or exchanged at Anné, and how to request a return.",
  refunds: "When and how Anné refunds payments made by M-Pesa, card or cash on delivery.",
  privacy: "How Anné collects, uses and protects your personal data under Kenya's Data Protection Act, 2019.",
  cookies: "The cookies Anné uses and how to change your cookie choices.",
  terms: "The terms and conditions that apply to purchases from Anné.",
};

export async function generateMetadata({ params }: { params: P }): Promise<Metadata> {
  const { slug } = await params;
  if (!isKey(slug)) return { title: "Policy" };
  return { title: POLICY_TITLES[slug], description: DESCRIPTIONS[slug], alternates: { canonical: `/policies/${slug}` } };
}


/** Renders the simple policy format: blank line = paragraph, "## " = heading, "- " = bullet. */
function PolicyBody({ text }: { text: string }) {
  const blocks = text.split(/\n{2,}/).map((b) => b.trim()).filter(Boolean);
  const out: React.ReactNode[] = [];
  blocks.forEach((block, i) => {
    const lines = block.split("\n");
    let buffer: string[] = [];
    const flush = (key: string) => {
      if (buffer.length) out.push(<p key={key}>{buffer.join(" ")}</p>);
      buffer = [];
    };
    let list: string[] = [];
    const flushList = (key: string) => {
      if (list.length) out.push(<ul key={key}>{list.map((li, k) => <li key={k}>{li}</li>)}</ul>);
      list = [];
    };
    lines.forEach((line, j) => {
      const l = line.trim();
      if (l.startsWith("## ")) {
        flush(`p${i}-${j}`);
        flushList(`l${i}-${j}`);
        out.push(<h2 key={`h${i}-${j}`}>{l.slice(3)}</h2>);
      } else if (l.startsWith("- ")) {
        flush(`p${i}-${j}`);
        list.push(l.slice(2));
      } else {
        flushList(`l${i}-${j}`);
        buffer.push(l);
      }
    });
    flush(`p${i}-end`);
    flushList(`l${i}-end`);
  });
  return <>{out}</>;
}

export default async function PolicyPage({ params }: { params: P }) {
  const { slug } = await params;
  if (!isKey(slug)) notFound();
  const s = await getSettings();
  const body = fillPolicy(s.policies[slug], policyVars(s));
  return (
    <div className="container-x pt-12 lg:pt-16">
      <div className="grid gap-12 lg:grid-cols-[220px_1fr]">
        <nav aria-label="Policies" className="lg:pt-24 order-2 lg:order-1">
          <p className="eyebrow mb-4">All policies</p>
          <ul className="space-y-2.5 text-[14px]">
            {POLICY_KEYS.map((k) => (
              <li key={k}>
                <Link href={`/policies/${k}`} aria-current={k === slug ? "page" : undefined} className={k === slug ? "text-orange-dark font-medium" : "hover:text-orange-dark"}>
                  {POLICY_TITLES[k]}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <article className="max-w-3xl order-1 lg:order-2">
          <p className="eyebrow">Customer care</p>
          <h1 className="mt-4 font-serif text-4xl sm:text-5xl">{POLICY_TITLES[slug]}</h1>
          {slug === "shipping" ? (
            <p className="mt-8 bg-baby-light px-5 py-4 text-[15px]">
              Flat delivery fee: <strong>KES {s.shipping.flatFee.toLocaleString("en-KE")}</strong> · Free delivery on orders over{" "}
              <strong>KES {s.shipping.freeThreshold.toLocaleString("en-KE")}</strong>. {s.shipping.note}
            </p>
          ) : null}
          <div className="mt-10 prose-anne policy-body text-[16px]">
            <PolicyBody text={body} />
          </div>
        </article>
      </div>
    </div>
  );
}
