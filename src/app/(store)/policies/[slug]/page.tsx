import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getSettings } from "@/lib/settings";

const TITLES = { shipping: "Shipping information", returns: "Returns policy", privacy: "Privacy policy", terms: "Terms & conditions" } as const;
type Slug = keyof typeof TITLES;
type P = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: P }): Promise<Metadata> {
  const { slug } = await params;
  return { title: TITLES[slug as Slug] ?? "Policy" };
}

export default async function PolicyPage({ params }: { params: P }) {
  const { slug } = await params;
  if (!(slug in TITLES)) notFound();
  const s = await getSettings();
  const body = s.policies[slug as Slug];
  return (
    <div className="container-x pt-12 lg:pt-16 max-w-3xl">
      <p className="eyebrow">Customer care</p>
      <h1 className="mt-4 font-serif text-5xl">{TITLES[slug as Slug]}</h1>
      {slug === "shipping" ? (
        <p className="mt-8 bg-baby-light px-5 py-4 text-[15px]">
          Flat delivery fee: <strong>KES {s.shipping.flatFee.toLocaleString("en-KE")}</strong> · Free delivery on orders over{" "}
          <strong>KES {s.shipping.freeThreshold.toLocaleString("en-KE")}</strong>. {s.shipping.note}
        </p>
      ) : null}
      <div className="mt-10 prose-anne text-[16px]">
        {body.split(/\n{2,}/).map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </div>
    </div>
  );
}
