import { cn } from "@/lib/utils";

/**
 * A share of a total as a hairline that ends in a dot. The whole line is the total, and even
 * the smallest share is long enough to see. `rest` is for what is left over, not a real item.
 * `tone` is for balances: green for what people owe you, red for what you owe.
 */
export function ShareMeter({ share, rest = false, tone }: { share: number; rest?: boolean; tone?: "get" | "give" }) {
  const end = `clamp(4px, ${Math.round(share * 10000) / 100}%, 100%)`;
  return (
    <span aria-hidden className="relative block h-2 w-full">
      <span className="absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 rounded-full bg-line-strong/30" />
      <span className="draw absolute inset-0">
        <span
          className={cn(
            "absolute top-1/2 left-0 h-0.5 -translate-y-1/2 rounded-full",
            rest ? "bg-line-strong" : tone === "get" ? "bg-get-mark" : tone === "give" ? "bg-give-mark" : "bg-mark",
          )}
          style={{ width: end }}
        />
        <span
          className={cn("absolute top-0 size-2 -translate-x-1/2 rounded-full dark:bg-foreground", rest || tone ? "bg-foreground" : "bg-(--lit)")}
          style={{ left: end }}
        />
      </span>
    </span>
  );
}
