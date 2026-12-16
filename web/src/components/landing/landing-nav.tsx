import Link from "next/link";
import { ConnectWalletButton } from "@/components/auth/connect-wallet-button";
import { DistroMark } from "@/components/brand/distro-mark";

const LINKS = [
  { href: "#how-it-works", label: "How it works" },
  { href: "#security", label: "Security" },
  { href: "#faq", label: "FAQ" },
];

/** Logo left, a pill of links in the middle, the wallet button right. */
export function LandingNav() {
  return (
    <header className="border-b border-border bg-background">
      <div className="mx-auto flex h-20 w-full max-w-6xl items-center justify-between gap-4 px-6">
        <Link href="/" className="flex items-center gap-2.5 text-primary">
          <DistroMark className="size-6" />
          <span className="text-[0.95rem] font-semibold tracking-tight text-foreground">Distro</span>
        </Link>
        <nav
          aria-label="Page"
          className="hidden items-center gap-1 rounded-full border border-border-soft bg-background p-1.5 shadow-xs md:flex"
        >
          <Link
            href="/"
            aria-current="page"
            className="rounded-full bg-secondary px-4 py-2 text-sm font-medium"
          >
            Home
          </Link>
          {LINKS.map((l) => (
            <a
              key={l.href}
              href={l.href}
              className="rounded-full px-4 py-2 text-sm text-charcoal-muted transition-colors hover:text-foreground"
            >
              {l.label}
            </a>
          ))}
        </nav>
        <ConnectWalletButton label="Get Started" size="default" className="rounded-full px-6" />
      </div>
    </header>
  );
}
