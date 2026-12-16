import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Plus } from "lucide-react";
import { verifySessionToken } from "@/lib/auth/session";
import { SESSION_COOKIE } from "@/lib/auth/constants";
import { findUserId } from "@/lib/db/users";
import { getDashboardStats, getRecentDistributions } from "@/lib/db/dashboard";
import { formatAmount } from "@/lib/recipients/format";
import { DistributionTable } from "@/components/distributions/distribution-table";
import { Panel } from "@/components/ui/panel";
import { PageHeader } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";

/**
 * Dashboard. Server-rendered from the verified session — the wallet address
 * comes from the signed JWT, never from client input, and every query is
 * scoped to that user's id on the server.
 *
 * Every figure here is read from the database. Nothing is placeholder: if a
 * counter reads zero, it is genuinely zero.
 */
export default async function DashboardPage() {
  const cookieStore = await cookies();
  const session = await verifySessionToken(cookieStore.get(SESSION_COOKIE)?.value);

  // Middleware guards this route; re-verifying here is defence in depth — never
  // render authenticated chrome without a verified session.
  if (!session) redirect("/");

  const userId = await findUserId(session.address);
  // A verified session whose user row is missing shouldn't happen (sign-in
  // provisions it), but treat it as "nothing yet" rather than crashing.
  const [stats, recent] = userId
    ? await Promise.all([getDashboardStats(userId), getRecentDistributions(userId)])
    : [null, []];

  const hasAnything =
    stats !== null && stats.inFlight + stats.completed + stats.failed + stats.drafts > 0;

  return (
    <>
      <PageHeader
        title="Distributions"
        description="Pay many wallets at once, tracked to the last payment."
      />

      {!hasAnything ? (
        <EmptyState />
      ) : (
        <div className="flex flex-col gap-5">
          <Panel id="counts" className="overflow-hidden" flush>
            <dl className="grid grid-cols-2 gap-px bg-border-soft sm:grid-cols-3 lg:grid-cols-6">
              <Stat label="Total" value={stats!.totalDistributions} />
              <Stat label="Scheduled" value={stats!.scheduled} />
              <Stat label="In flight" value={stats!.inFlight} />
              <Stat label="Completed" value={stats!.completed} />
              <Stat label="Needs attention" value={stats!.failed} emphasise={stats!.failed > 0} />
              <Stat label="Drafts" value={stats!.drafts} />
            </dl>
          </Panel>

          <Panel
            id="volume"
            title="Total volume"
            description="Grouped by token. Amounts in different tokens are never summed."
          >
            {stats!.totalDistributed.length === 0 ? (
              <p className="text-sm text-muted-foreground">Nothing has been paid out yet.</p>
            ) : (
              <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
                {stats!.totalDistributed.map((t) => (
                  <div key={t.tokenSymbol}>
                    <dt className="font-mono text-xs text-muted-foreground">{t.tokenSymbol}</dt>
                    <dd className="num mt-1 font-mono text-xl">
                      {formatAmount(BigInt(t.total), t.tokenDecimals)}
                    </dd>
                  </div>
                ))}
              </dl>
            )}
          </Panel>

          <Panel
            id="recent"
            title="Recent activity"
            flush
            action={
              <Link
                href="/dashboard/history"
                className="text-[13px] text-primary-text hover:underline"
              >
                View all
              </Link>
            }
          >
            <DistributionTable rows={recent} />
          </Panel>
        </div>
      )}

      <ScheduledNotice />
    </>
  );
}

function Stat({ label, value, emphasise }: { label: string; value: number; emphasise?: boolean }) {
  return (
    <div className="bg-background px-5 py-4">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd
        className={`num mt-1.5 font-mono text-[1.625rem] leading-none ${emphasise ? "text-warning" : "text-foreground"}`}
      >
        {value}
      </dd>
    </div>
  );
}

function EmptyState() {
  return (
    <Panel id="first" title="Create your first distribution">
      <p className="max-w-xl text-sm text-charcoal-muted">
        Name it, pick a token, add recipients from a CSV or by pasting, review the total, then
        approve in your wallet. Everyone is paid in one transaction.
      </p>
      <div className="mt-5">
        <Button render={<Link href="/dashboard/new" />}>
          <Plus />
          New distribution
        </Button>
      </div>
    </Panel>
  );
}

/**
 * Scheduling is a Tier-2 (escrow) capability and the contracts aren't deployed,
 * so there is deliberately no "Upcoming executions" list. This states the real
 * position instead.
 */
function ScheduledNotice() {
  return (
    <p className="mt-6 text-xs text-muted-foreground">
      Scheduled distributions arrive with the escrow contracts. Today every distribution executes
      immediately, while you sign.{" "}
      <a
        href="https://github.com/tweetbysobur/distro/blob/main/docs/ROADMAP.md"
        target="_blank"
        rel="noreferrer"
        className="underline underline-offset-4 hover:text-foreground"
      >
        Roadmap
      </a>
    </p>
  );
}
