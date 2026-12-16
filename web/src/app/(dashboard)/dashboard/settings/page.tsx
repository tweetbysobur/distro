import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { verifySessionToken } from "@/lib/auth/session";
import { SESSION_COOKIE } from "@/lib/auth/constants";
import { getUserProfile } from "@/lib/db/users";
import { chainLabel, supportedChains } from "@/config/chains";
import { Panel } from "@/components/ui/panel";
import { PageHeader } from "@/components/ui/page-header";
import { DisconnectWalletCard } from "@/components/settings/disconnect-wallet-card";

/**
 * Account settings. Deliberately small: there is no notification-preference
 * or org/team schema yet, so this shows only what actually exists — wallet
 * identity and session network — rather than inventing fields with nowhere
 * real to save.
 */
export default async function SettingsPage() {
  const cookieStore = await cookies();
  const session = await verifySessionToken(cookieStore.get(SESSION_COOKIE)?.value);
  if (!session) redirect("/");

  const profile = await getUserProfile(session.address);
  const explorer = supportedChains.find((c) => c.id === session.chainId)?.blockExplorers?.default
    .url;

  return (
    <>
      <PageHeader title="Settings" description="Your account and connected wallet." />

      <div className="flex max-w-2xl flex-col gap-5">
        <Panel id="account" title="Account">
          <dl className="flex flex-col gap-3 text-sm">
            <Row label="Wallet address">
              <span className="flex items-center gap-1.5 font-mono break-all">
                {session.address}
                {explorer ? (
                  <a
                    href={`${explorer}/address/${session.address}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-muted-foreground hover:text-foreground"
                    aria-label="View on block explorer"
                  >
                    <ExternalLink className="size-3.5" />
                  </a>
                ) : null}
              </span>
            </Row>
            <Row label="Network">{chainLabel(session.chainId)}</Row>
            {profile ? (
              <Row label="Member since">{new Date(profile.memberSince).toLocaleDateString()}</Row>
            ) : null}
          </dl>
        </Panel>

        <Panel
          id="wallet"
          title="Wallet"
          description="Distro never has access to your private key. Every transaction is signed in your own wallet."
        >
          <DisconnectWalletCard />
        </Panel>
      </div>
    </>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 border-t border-border-soft pt-3 first:border-t-0 first:pt-0">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right">{children}</dd>
    </div>
  );
}
