import { History, Layers, ListChecks, Plus, Settings } from "lucide-react";
import { DistroMark } from "@/components/brand/distro-mark";

/**
 * A static picture of the dashboard on a first visit, in a browser window on
 * the brand field. It shows the real layout with nothing invented: no sample
 * names, no amounts. Empty values are dashes, as they are in the app.
 */
export function ProductFrame() {
  const nav = [
    { label: "Distributions", icon: ListChecks, active: true },
    { label: "History", icon: History },
    { label: "Templates", icon: Layers },
    { label: "Settings", icon: Settings },
  ];
  const counts = ["Total", "Scheduled", "In flight", "Completed", "Needs attention", "Drafts"];
  return (
    <div className="brand-field relative isolate overflow-hidden rounded-t-3xl px-4 pt-6 sm:px-12 sm:pt-10">
      <DistroMark
        decorative
        className="pointer-events-none absolute -top-16 right-4 -z-10 h-72 w-auto text-white opacity-[0.1] sm:right-24"
      />
      <ReviewGlass />
      <div
        aria-hidden
        className="mx-auto mt-6 max-w-4xl overflow-hidden rounded-t-2xl border border-white/30 bg-background shadow-[0_24px_64px_-24px_rgba(35,24,120,0.5)]"
      >
        <div className="flex items-center gap-2 border-b border-border-soft px-4 py-3">
          <span className="size-2.5 rounded-full bg-[#ff5f57]" />
          <span className="size-2.5 rounded-full bg-[#febc2e]" />
          <span className="size-2.5 rounded-full bg-[#28c840]" />
          <span className="mx-auto rounded-lg bg-secondary px-6 py-1 font-mono text-[11px] text-muted-foreground">
            getdistro.vercel.app/dashboard
          </span>
        </div>
        <div className="flex h-[22rem] bg-canvas sm:h-[26rem]">
          <div className="hidden w-48 shrink-0 flex-col gap-3 bg-background p-3 sm:flex">
            <div className="flex items-center gap-2 px-2 py-1 text-primary">
              <DistroMark className="size-4" />
              <span className="text-sm font-semibold text-foreground">Distro</span>
            </div>
            <div className="flex h-9 items-center justify-center gap-1.5 rounded-2xl bg-primary text-xs font-medium text-primary-foreground">
              <Plus className="size-3.5" />
              New distribution
            </div>
            <ul className="flex flex-col gap-0.5">
              {nav.map((n) => (
                <li
                  key={n.label}
                  className={`flex h-9 items-center gap-2.5 rounded-2xl px-2.5 text-xs ${
                    n.active
                      ? "bg-light-purple font-medium text-primary-text"
                      : "text-charcoal-muted"
                  }`}
                >
                  <n.icon className="size-3.5" />
                  {n.label}
                </li>
              ))}
            </ul>
          </div>
          <div className="min-w-0 flex-1 p-3 sm:p-4">
            <div className="hero-field rounded-2xl px-5 py-4 text-primary-foreground">
              <p className="text-lg font-semibold tracking-tight">Distributions</p>
              <p className="mt-1 text-xs text-primary-foreground/90">
                Pay many wallets at once, tracked to the last payment.
              </p>
            </div>
            <div className="mt-3 grid grid-cols-3 gap-px overflow-hidden rounded-2xl border border-border bg-border-soft sm:grid-cols-6">
              {counts.map((c) => (
                <div key={c} className="bg-background px-3 py-3">
                  <p className="truncate text-[10px] text-muted-foreground">{c}</p>
                  <p className="num mt-1 font-mono text-lg leading-none">—</p>
                </div>
              ))}
            </div>
            <div className="mt-3 rounded-2xl border border-border bg-background">
              <p className="px-4 py-3 text-xs font-semibold">Recent activity</p>
              <div className="border-t border-border-soft px-4 py-3 text-xs text-muted-foreground">
                Distributions you create show up here, with every payment.
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** The review step as a document on a glass card. Values that depend on the
 * user's list are dashes; the network is the one fact that is always true. */
function ReviewGlass() {
  const rows = [
    ["Recipients", "—"],
    ["Total", "—"],
    ["Network", "Monad Mainnet"],
    ["Gas estimate", "—"],
  ];
  return (
    <div className="glass-card mx-auto max-w-4xl rounded-2xl px-5 py-4 text-primary-foreground">
      <p className="text-xs font-medium text-primary-foreground/85">Review before you approve</p>
      <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-4">
        {rows.map(([k, v]) => (
          <div key={k}>
            <dt className="text-xs text-primary-foreground/80">{k}</dt>
            <dd className="num mt-0.5 font-mono text-sm">{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
