import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import Link from "next/link";
import { ChevronRight, ChevronLeft } from "lucide-react";
import { verifySessionToken } from "@/lib/auth/session";
import { SESSION_COOKIE } from "@/lib/auth/constants";
import { findUserId } from "@/lib/db/users";
import { getHistory, HISTORY_GROUPS, type HistoryGroup } from "@/lib/db/dashboard";
import { DistributionTable } from "@/components/distributions/distribution-table";
import { Panel } from "@/components/ui/panel";
import { PageHeader } from "@/components/ui/page-header";

const PAGE_SIZE = 20;
const GROUP_LABELS: Record<HistoryGroup, string> = {
  active: "Active",
  scheduled: "Scheduled",
  completed: "Completed",
  failed: "Failed",
};
const FILTERS: { value: HistoryGroup | "all"; label: string }[] = [
  { value: "all", label: "All" },
  ...HISTORY_GROUPS.map((g) => ({ value: g, label: GROUP_LABELS[g] })),
];

/**
 * Full distribution history — the audit trail. Filters and page number live
 * in the URL (not client state), so a reload or a shared link reproduces the
 * exact same view, and a failed fetch never loses the user's filter choice.
 *
 * Filtered by group (Active / Scheduled / Completed / Failed), not raw
 * status — a distribution's lifecycle spans more statuses than a creator
 * should have to know about, and the two kinds (immediate/scheduled) don't
 * even share a vocabulary for "in progress" (see lib/db/dashboard.ts).
 */
export default async function HistoryPage({
  searchParams,
}: {
  searchParams: Promise<{ group?: string; page?: string }>;
}) {
  const cookieStore = await cookies();
  const session = await verifySessionToken(cookieStore.get(SESSION_COOKIE)?.value);
  if (!session) redirect("/");

  const userId = await findUserId(session.address);
  const { group: rawGroup, page: rawPage } = await searchParams;
  const group = FILTERS.some((f) => f.value === rawGroup)
    ? (rawGroup as HistoryGroup | "all")
    : "all";
  const page = Math.max(1, Number.parseInt(rawPage ?? "1", 10) || 1);

  const { rows, total } = userId
    ? await getHistory(userId, {
        group: group === "all" ? undefined : group,
        page,
        pageSize: PAGE_SIZE,
      })
    : { rows: [], total: 0 };

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <>
      <PageHeader
        title="History"
        description="Every distribution you have created. Filter by status."
      />

      <nav className="mb-4 flex flex-wrap gap-1.5" aria-label="Filter by status">
        {FILTERS.map((f) => (
          <Link
            key={f.value}
            href={f.value === "all" ? "/dashboard/history" : `/dashboard/history?group=${f.value}`}
            aria-current={group === f.value ? "page" : undefined}
            className={`rounded-2xl border px-3.5 py-1.5 text-[13px] font-medium transition-colors ${
              group === f.value
                ? "border-primary/30 bg-light-purple text-primary-text"
                : "border-border bg-background text-charcoal-muted hover:text-foreground"
            }`}
          >
            {f.label}
          </Link>
        ))}
      </nav>

      {rows.length === 0 ? (
        <Panel
          id="empty"
          title={group !== "all" ? "Nothing matches this filter" : "No distributions yet"}
        >
          <p className="text-sm text-charcoal-muted">
            {group !== "all"
              ? "Pick a different status, or view all distributions."
              : "Distributions you create show up here, with every payment."}
          </p>
        </Panel>
      ) : (
        <>
          <Panel id="history" flush>
            <DistributionTable rows={rows} />
          </Panel>

          {totalPages > 1 ? (
            <div className="mt-4 flex items-center justify-between text-sm">
              <Link
                href={pageHref(group, page - 1)}
                aria-disabled={page <= 1}
                className={`inline-flex items-center gap-1 ${
                  page <= 1
                    ? "pointer-events-none text-muted-foreground/40"
                    : "text-charcoal-muted hover:text-foreground"
                }`}
              >
                <ChevronLeft className="size-4" />
                Previous
              </Link>
              <span className="num text-xs text-muted-foreground">
                Page {page} of {totalPages}
              </span>
              <Link
                href={pageHref(group, page + 1)}
                aria-disabled={page >= totalPages}
                className={`inline-flex items-center gap-1 ${
                  page >= totalPages
                    ? "pointer-events-none text-muted-foreground/40"
                    : "text-charcoal-muted hover:text-foreground"
                }`}
              >
                Next
                <ChevronRight className="size-4" />
              </Link>
            </div>
          ) : null}
        </>
      )}
    </>
  );
}

function pageHref(group: HistoryGroup | "all", page: number): string {
  const params = new URLSearchParams();
  if (group !== "all") params.set("group", group);
  if (page > 1) params.set("page", String(page));
  const qs = params.toString();
  return qs ? `/dashboard/history?${qs}` : "/dashboard/history";
}
