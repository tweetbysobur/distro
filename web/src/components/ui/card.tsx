import { cn } from "@/lib/utils";

/** A flat card: hairline border, no shadow, no hover lift. Never nest a card in a card. */
export function Card({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card"
      className={cn(
        "rounded-2xl border border-border bg-card p-8 text-card-foreground",
        className,
      )}
      {...props}
    />
  );
}
