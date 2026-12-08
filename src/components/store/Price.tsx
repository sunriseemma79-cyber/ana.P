import { cn, formatKES } from "@/lib/utils";

export function Price({
  price,
  original,
  className,
  size = "md",
}: {
  price: number;
  original?: number | null;
  className?: string;
  size?: "md" | "lg";
}) {
  return (
    <div className={cn("flex items-baseline gap-2 flex-wrap", className)}>
      <span className={cn("font-medium", size === "lg" ? "text-2xl" : "text-[15px]", original ? "text-orange-dark" : "text-ink")}>
        {formatKES(price)}
      </span>
      {original ? (
        <span className={cn("text-muted line-through", size === "lg" ? "text-base" : "text-[13px]")}>
          <span className="sr-only">Was </span>
          {formatKES(original)}
        </span>
      ) : null}
    </div>
  );
}
