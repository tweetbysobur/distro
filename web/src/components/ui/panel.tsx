import { cn } from "@/lib/utils";

/**
 * A titled card on a dashboard page. Flat: a hairline border, no shadow, no
 * hover lift. The title row sits above a soft divider; `action` is top right.
 * Pass `flush` when the body is a table that should run edge to edge.
 */
export function Panel({
  id,
  title,
  description,
  action,
  flush,
  className,
  children,
}: {
  id: string;
  title?: string;
  description?: React.ReactNode;
  action?: React.ReactNode;
  flush?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  const headingId = `${id}-heading`;
  return (
    <section
      aria-labelledby={title ? headingId : undefined}
      className={cn("min-w-0 rounded-2xl border border-border bg-background", className)}
    >
      {title ? (
        <div className="flex items-start justify-between gap-4 px-5 pt-4 pb-3">
          <div className="min-w-0">
            <h2 id={headingId} className="text-[15px] font-semibold text-foreground">
              {title}
            </h2>
            {description ? (
              <p className="mt-1 text-[13px] text-muted-foreground">{description}</p>
            ) : null}
          </div>
          {action}
        </div>
      ) : null}
      <div className={cn(title && "border-t border-border-soft", !flush && "px-5 py-4")}>
        {children}
      </div>
    </section>
  );
}
