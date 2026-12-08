import Link from "next/link";
import { cn } from "@/lib/utils";

export function Logo({ className, href = "/" }: { className?: string; href?: string }) {
  return (
    <Link href={href} aria-label="Anné — home" className={cn("font-serif tracking-[0.02em] leading-none text-ink", className)}>
      Ann<span className="relative inline-block">
        e
        <span aria-hidden className="absolute left-[0.16em] -top-[0.05em] h-[0.13em] w-[0.28em] origin-bottom-left -rotate-[38deg] rounded-full bg-orange" />
      </span>
    </Link>
  );
}
