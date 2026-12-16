import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import Link from "next/link";
import { verifySessionToken } from "@/lib/auth/session";
import { SESSION_COOKIE } from "@/lib/auth/constants";
import { findUserId } from "@/lib/db/users";
import { listTemplates } from "@/lib/db/templates";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { PageHeader } from "@/components/ui/page-header";
import { DeleteTemplateButton } from "@/components/templates/template-actions";

/**
 * Saved distribution shapes (token + recipient list), reusable as a starting
 * point for a new distribution — built for recurring payroll/rewards rather
 * than one-off runs. Real rows only: a template exists here because it was
 * explicitly saved from the create flow's review step.
 */
export default async function TemplatesPage() {
  const cookieStore = await cookies();
  const session = await verifySessionToken(cookieStore.get(SESSION_COOKIE)?.value);
  if (!session) redirect("/");

  const userId = await findUserId(session.address);
  const templates = userId ? await listTemplates(userId) : [];

  return (
    <>
      <PageHeader
        title="Templates"
        description="Saved token and recipient lists, ready to reuse for a recurring distribution."
      />

      {templates.length === 0 ? (
        <Panel id="empty" title="No templates yet">
          <p className="max-w-xl text-sm text-charcoal-muted">
            Save a template from the review step of a distribution. Start the next run from it
            instead of entering everything again.
          </p>
          <div className="mt-5">
            <Button render={<Link href="/dashboard/new" />}>New distribution</Button>
          </div>
        </Panel>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {templates.map((t) => (
            <li key={t.id}>
              <Panel id={`t-${t.id}`} title={t.name} className="h-full">
                <p className="num font-mono text-xs text-muted-foreground">
                  {t.tokenSymbol} · {t.recipientCount} recipient{t.recipientCount === 1 ? "" : "s"}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Saved {new Date(t.createdAt).toLocaleDateString()}
                </p>
                <div className="mt-4 flex items-center justify-between">
                  <Button size="sm" render={<Link href={`/dashboard/new?template=${t.id}`} />}>
                    Use template
                  </Button>
                  <DeleteTemplateButton id={t.id} />
                </div>
              </Panel>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
