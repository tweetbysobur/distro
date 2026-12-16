import { cn } from "@/lib/utils";

/** Status is plain text with a dot. Grey means nothing has happened yet, never "fine". */
const TONES = {
  success: "bg-success",
  warning: "bg-warning",
  danger: "bg-destructive",
  active: "bg-primary",
  idle: "bg-muted-foreground/50",
} as const;

export type StatusTone = keyof typeof TONES;

export function Status({
  tone = "idle",
  live,
  children,
  className,
}: {
  tone?: StatusTone;
  live?: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span className={cn("inline-flex items-center gap-2 text-sm", className)}>
      <span className="relative flex size-2 shrink-0" aria-hidden>
        {live ? (
          <span
            className={cn(
              "absolute inline-flex size-full animate-ping rounded-full opacity-50 motion-reduce:hidden",
              TONES[tone],
            )}
          />
        ) : null}
        <span className={cn("relative inline-flex size-2 rounded-full", TONES[tone])} />
      </span>
      <span>{children}</span>
    </span>
  );
}
