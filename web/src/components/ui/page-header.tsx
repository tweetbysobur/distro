import { DistroMark } from "@/components/brand/distro-mark";

/**
 * The top card of a dashboard page: the brand field with the Distro mark
 * set large behind it, cut by the card edge. `action` sits at the right.
 */
export function PageHeader({
  title,
  description,
  action,
  back,
}: {
  title: string;
  description?: React.ReactNode;
  action?: React.ReactNode;
  back?: React.ReactNode;
}) {
  return (
    <header className="hero-field relative isolate mb-5 overflow-hidden rounded-2xl px-5 py-5 text-primary-foreground sm:px-6">
      <DistroMark
        decorative
        className="pointer-events-none absolute -top-10 -right-8 -z-10 h-64 w-auto text-white opacity-[0.12]"
      />
      {back ? <div className="mb-3 text-sm text-primary-foreground/85">{back}</div> : null}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-[24px] font-semibold tracking-tight">{title}</h1>
          {description ? (
            <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-primary-foreground/90">
              {description}
            </p>
          ) : null}
        </div>
        {action}
      </div>
    </header>
  );
}
