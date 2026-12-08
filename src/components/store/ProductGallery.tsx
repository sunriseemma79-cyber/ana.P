"use client";
import Image from "next/image";
import { useState } from "react";
import { cn } from "@/lib/utils";

export function ProductGallery({ images, name }: { images: { url: string; alt: string }[]; name: string }) {
  const [i, setI] = useState(0);
  if (!images.length) return <div className="aspect-[4/5] bg-mist" />;
  return (
    <div className="flex flex-col-reverse gap-4 md:flex-row">
      {images.length > 1 ? (
        <div className="flex md:flex-col gap-3" role="tablist" aria-label="Product photos">
          {images.map((img, idx) => (
            <button
              key={img.url}
              role="tab"
              aria-selected={idx === i}
              aria-label={`Photo ${idx + 1}`}
              onClick={() => setI(idx)}
              className={cn("relative h-20 w-16 shrink-0 overflow-hidden bg-mist border transition-colors", idx === i ? "border-ink" : "border-transparent opacity-70 hover:opacity-100")}
            >
              <Image src={img.url} alt="" fill sizes="64px" className="object-cover" />
            </button>
          ))}
        </div>
      ) : null}
      <div className="relative flex-1 aspect-[4/5] overflow-hidden bg-mist">
        <Image src={images[i].url} alt={images[i].alt || name} fill priority sizes="(min-width:1024px) 50vw, 100vw" className="object-cover" />
      </div>
    </div>
  );
}
