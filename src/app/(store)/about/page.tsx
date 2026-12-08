import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "About Anné", description: "Anné is a modern fragrance boutique curating authentic designer and niche perfumes." };

export default async function AboutPage() {
  const s = await getSettings();
  return (
    <div className="container-x pt-12 lg:pt-16">
      <div className="grid gap-12 lg:grid-cols-2 lg:gap-20 items-center">
        <div>
          <p className="eyebrow">Our story</p>
          <h1 className="mt-4 font-serif text-5xl sm:text-6xl">{s.about.heading}</h1>
          <p className="mt-8 font-serif text-2xl italic leading-relaxed text-[#3a3a3a]">“{s.brandStory.text}”</p>
        </div>
        <div className="relative aspect-[4/5] overflow-hidden bg-mist">
          <Image src={s.brandStory.imageUrl} alt="Perfume bottles" fill priority sizes="(min-width:1024px) 50vw, 100vw" className="object-cover" />
        </div>
      </div>
      <div className="mx-auto mt-20 max-w-2xl prose-anne text-[17px]">
        {s.about.body.split(/\n{2,}/).map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </div>
      <div className="mt-12 text-center">
        <Link href="/shop" className="btn-primary px-10">Explore the boutique</Link>
      </div>
    </div>
  );
}
