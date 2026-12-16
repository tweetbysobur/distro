import Link from "next/link";
import { ArrowRight, ExternalLink } from "lucide-react";
import { Status } from "@/components/ui/status";
import { ConnectWalletButton } from "@/components/auth/connect-wallet-button";
import { DistroMark } from "@/components/brand/distro-mark";
import { LandingNav } from "@/components/landing/landing-nav";
import { ProductFrame } from "@/components/landing/product-frame";
import { SignedInRedirectNotice } from "./signed-in-redirect-notice";
import { AuthRedirect } from "./auth-redirect";

/**
 * Distro landing page.
 *
 * Written from what is live today: immediate distributions on Monad mainnet,
 * ERC-20 and native MON. Scheduling is not live and is marked as such. No
 * logos, testimonials, counts or sample data, and no audit claim, because
 * the contracts are not audited.
 */

const MULTISEND = "0xd9C74a4E9FccD971960b76AF204c0c3b7cbe4538";
const MULTISEND_NATIVE = "0x856Cd381Fbc2d6f880a509F372F2c806d89415b4";
const EXPLORER = "https://monadscan.com/address";
const REPO = "https://github.com/tweetbysobur/distro";

export default async function MarketingPage({
  searchParams,
}: {
  searchParams: Promise<{ redirect?: string }>;
}) {
  const { redirect } = await searchParams;

  return (
    <>
      <LandingNav />
      <AuthRedirect />
      <main className="flex flex-1 flex-col">
        {redirect ? (
          <div className="mx-auto w-full max-w-5xl px-6 pt-6">
            <SignedInRedirectNotice />
          </div>
        ) : null}
        <Hero />
        <HowItWorks />
        <Security />
        <Faq />
        <ClosingBand />
      </main>
      <Footer />
    </>
  );
}

function Hero() {
  return (
    <section className="dot-texture">
      <div className="mx-auto flex w-full max-w-6xl flex-col items-center px-6 pt-20 text-center sm:pt-28">
        <h1 className="max-w-4xl font-serif text-[clamp(2.75rem,7vw,5.25rem)] leading-[0.98] tracking-[-0.02em] text-balance">
          Pay hundreds of wallets in one transaction
        </h1>
        <p className="mt-6 max-w-xl text-lg text-pretty text-charcoal-muted">
          Import recipients, pick a token, review the total and approve once. Distro records every
          payment onchain.
        </p>
        <div className="mt-9 mb-16">
          <ConnectWalletButton
            label="Start a distribution"
            size="lg"
            className="h-14 gap-4 rounded-full pr-2 pl-7 text-base"
            trailing={
              <span className="flex size-10 items-center justify-center rounded-full bg-background text-primary">
                <ArrowRight className="size-4" />
              </span>
            }
          />
        </div>
      </div>
      <div className="mx-auto w-full max-w-6xl px-0 sm:px-6">
        <ProductFrame />
        <div className="rounded-b-3xl border border-t-0 border-border-soft bg-canvas px-6 py-8 text-center">
          <p className="text-sm font-medium text-charcoal-muted">Pays out</p>
          <ul className="mt-3 flex flex-wrap items-center justify-center gap-x-10 gap-y-2 text-base text-foreground">
            <li>Any ERC-20</li>
            <li>Native MON</li>
            <li>From a CSV or a pasted list</li>
            <li>On Monad Mainnet</li>
          </ul>
        </div>
      </div>
    </section>
  );
}

/** One card style for the whole page: white, 1px border, 16px radius, flat.
 * Hover changes the border colour only. */
const CARD =
  "flex flex-col rounded-2xl border border-border bg-background p-6 transition-colors hover:border-border-strong";

type Step = { title: string; body: string; detail: [string, string][] };

const STEPS: Step[] = [
  {
    title: "Add recipients",
    body: "Upload a CSV or paste a list. Every address is checked and duplicates are flagged before you commit.",
    detail: [["Format", "address,amount"]],
  },
  {
    title: "Choose a token",
    body: "Any ERC-20 by address, or native MON. Your balance shows before you send.",
    detail: [["Listed", "MON, WMON, USDC, USDT0, AUSD, WETH, WBTC"]],
  },
  {
    title: "Review",
    body: "See the recipient count, the total and the gas estimate. Nothing sends until you approve.",
    detail: [
      ["Recipients", "—"],
      ["Total", "—"],
      ["Gas estimate", "—"],
    ],
  },
  {
    title: "Approve",
    body: "Distro sends the batches from your wallet and records each payment. Every transaction links to the block explorer.",
    detail: [
      ["Network", "Monad Mainnet"],
      ["Transaction", "—"],
    ],
  },
];

function HowItWorks() {
  return (
    <section id="how-it-works" className="scroll-mt-6">
      <div className="mx-auto w-full max-w-6xl px-6 py-28">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <h2 className="max-w-xl text-balance font-serif text-[clamp(2.25rem,4.5vw,3.5rem)] leading-[1.02] tracking-[-0.01em]">
            From a list of addresses to everyone paid
          </h2>
          <p className="max-w-sm text-charcoal-muted">
            Scheduled runs are not live yet. They need the escrow contract, which waits on an
            external audit.
          </p>
        </div>
        <ol className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((st) => (
            <li key={st.title} className="flex">
              <article className={`${CARD} w-full`}>
                <h3 className="text-lg font-semibold tracking-tight">{st.title}</h3>
                <p className="mt-2 text-sm text-charcoal-muted">{st.body}</p>
                <dl className="mt-auto flex flex-col gap-1.5 border-t border-border-soft pt-4 text-xs">
                  {st.detail.map(([k, v]) => (
                    <div key={k} className="flex items-baseline justify-between gap-4">
                      <dt className="shrink-0 text-muted-foreground">{k}</dt>
                      <dd className="num text-right font-mono text-foreground">{v}</dd>
                    </div>
                  ))}
                </dl>
              </article>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

const FACTS = [
  {
    title: "Non-custodial",
    body: "Tokens move from your wallet to each recipient in one call. The contracts hold no balance between transactions.",
  },
  {
    title: "A failure stays one failure",
    body: "One recipient that reverts does not stop the others. Failed amounts stay in your wallet, and you retry only those.",
  },
  {
    title: "A public record",
    body: "Every payment is an onchain transaction. You check a distribution on the block explorer, not on Distro's word.",
  },
];

const CONTRACTS = [
  { name: "Multisend", note: "ERC-20", address: MULTISEND },
  { name: "MultisendNative", note: "Native MON", address: MULTISEND_NATIVE },
];

function Security() {
  return (
    <section id="security" className="scroll-mt-6 bg-canvas">
      <div className="mx-auto w-full max-w-6xl px-6 py-28">
        <h2 className="max-w-2xl text-balance font-serif text-[clamp(2.25rem,4.5vw,3.5rem)] leading-[1.02] tracking-[-0.01em]">
          The guarantees live in the contracts
        </h2>
        <ul className="mt-14 grid gap-4 sm:grid-cols-3">
          {FACTS.map((f) => (
            <li key={f.title} className="flex">
              <article className={`${CARD} w-full`}>
                <h3 className="text-lg font-semibold tracking-tight">{f.title}</h3>
                <p className="mt-2 text-sm text-charcoal-muted">{f.body}</p>
              </article>
            </li>
          ))}
        </ul>

        <div className="mt-4 rounded-2xl border border-border bg-background">
          <div className="flex flex-wrap items-center justify-between gap-3 px-6 pt-5 pb-4">
            <h3 className="text-[15px] font-semibold">Live contracts</h3>
            <Status tone="warning">Unaudited</Status>
          </div>
          <ul className="divide-y divide-border-soft border-t border-border-soft">
            {CONTRACTS.map((c) => (
              <li
                key={c.name}
                className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 px-6 py-4"
              >
                <div>
                  <p className="text-sm font-medium">{c.name}</p>
                  <p className="text-xs text-muted-foreground">{c.note}, Monad Mainnet</p>
                </div>
                <ExternalLinkText href={`${EXPLORER}/${c.address}`}>
                  <span className="num font-mono text-xs break-all">{c.address}</span>
                </ExternalLinkText>
              </li>
            ))}
          </ul>
          <p className="border-t border-border-soft px-6 py-4 text-xs text-muted-foreground">
            The escrow contract for scheduling is not deployed.{" "}
            <ExternalLinkText href={REPO}>Source code</ExternalLinkText>
          </p>
        </div>
      </div>
    </section>
  );
}

function ExternalLinkText({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="inline-flex items-center gap-1.5 text-primary-text hover:underline"
    >
      {children}
      <ExternalLink className="size-3 shrink-0" />
    </a>
  );
}

const FAQ = [
  {
    q: "Does Distro hold my funds?",
    a: "No. Tokens move from your wallet to each recipient in a single transaction. The contracts keep no balance and Distro never has your keys.",
  },
  {
    q: "What happens if a payment fails?",
    a: "The rest still go through. The failed amount stays in your wallet and you can retry only the failed recipients. Nobody is paid twice.",
  },
  {
    q: "Which tokens can I send?",
    a: "Any standard ERC-20 on Monad, chosen by address, and native MON.",
  },
  {
    q: "Do recipients need to do anything?",
    a: "No. Distro pushes tokens to them. There is no claim step and no portal.",
  },
  {
    q: "How large can a distribution be?",
    a: "Long lists are split into batches that fit a block's gas limit, so one workflow can cover hundreds of recipients.",
  },
  {
    q: "Is it live?",
    a: "Immediate distributions run on Monad mainnet. The contracts are unaudited, so start with an amount you are comfortable with. Scheduling is not live.",
  },
];

function Faq() {
  return (
    <section id="faq" className="scroll-mt-6">
      <div className="mx-auto grid w-full max-w-6xl gap-12 px-6 py-28 lg:grid-cols-[1fr_1.4fr]">
        <h2 className="font-serif text-[clamp(2.25rem,4.5vw,3.5rem)] leading-[1.02] tracking-[-0.01em]">
          Questions
        </h2>
        <div className="rounded-2xl border border-border bg-background px-6">
          {FAQ.map((it) => (
            <details key={it.q} className="group border-b border-border-soft py-5 last:border-b-0">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-base font-medium">
                {it.q}
                <span
                  aria-hidden
                  className="text-primary transition-transform group-open:rotate-45 motion-reduce:transition-none"
                >
                  +
                </span>
              </summary>
              <p className="mt-3 max-w-xl text-sm text-charcoal-muted">{it.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

function ClosingBand() {
  return (
    <section className="mx-auto w-full max-w-6xl px-0 pb-24 sm:px-6">
      <div className="brand-field-deep relative isolate overflow-hidden px-6 py-16 sm:rounded-3xl sm:py-24">
        <DistroMark
          decorative
          className="pointer-events-none absolute -right-10 -bottom-16 -z-10 h-96 w-auto text-white opacity-[0.1]"
        />
        <div className="glass-card mx-auto max-w-xl rounded-3xl px-8 py-12 text-center text-primary-foreground">
          <h2 className="text-balance font-serif text-[clamp(2.25rem,5vw,3.5rem)] leading-[1] tracking-[-0.01em]">
            Send your first distribution
          </h2>
          <p className="mt-4 text-sm text-primary-foreground/90">
            Any ERC-20 or native MON, on Monad Mainnet. Nothing sends until you approve.
          </p>
          <div className="mt-8 flex justify-center">
            <ConnectWalletButton
              label="Connect wallet"
              size="lg"
              className="h-14 rounded-full bg-background px-8 text-base text-primary-text hover:bg-light-purple"
            />
          </div>
        </div>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="border-t border-border-soft">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-6 py-10 text-sm text-charcoal-muted sm:flex-row sm:items-center sm:justify-between">
        <p className="flex items-center gap-2 text-foreground">
          <DistroMark className="size-4 text-primary" />
          <span className="font-semibold">Distro</span>
          <span className="font-normal text-charcoal-muted">
            Not a wallet, exchange, bridge, bank or custodian.
          </span>
        </p>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2">
          <Link href="/dashboard" className="hover:text-foreground">
            Dashboard
          </Link>
          <a href={REPO} target="_blank" rel="noreferrer" className="hover:text-foreground">
            GitHub
          </a>
          <a href={`${REPO}/tree/main/docs`} target="_blank" rel="noreferrer" className="hover:text-foreground">
            Docs
          </a>
          <a href="https://monadscan.com" target="_blank" rel="noreferrer" className="hover:text-foreground">
            Monad Explorer
          </a>
        </nav>
      </div>
    </footer>
  );
}
