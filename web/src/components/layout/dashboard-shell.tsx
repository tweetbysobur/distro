"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Menu, Plus, X } from "lucide-react";
import { ConnectWalletButton } from "@/components/auth/connect-wallet-button";
import { DistroMark } from "@/components/brand/distro-mark";
import { Button } from "@/components/ui/button";
import { DashboardNav } from "@/components/layout/dashboard-nav";
import { NetworkBanner } from "@/components/layout/network-banner";

function Logo() {
  return (
    <Link href="/" className="inline-flex items-center gap-2.5 rounded-lg text-primary">
      <DistroMark className="size-6 shrink-0" />
      <span className="text-[17px] font-semibold tracking-tight text-foreground">Distro</span>
    </Link>
  );
}

/**
 * The dashboard frame, after CUPA's app shell: on desktop one white panel
 * with the sidebar inside a grey surround, and a tinted pane where the page
 * scrolls. On a phone it is a plain page with a header and a menu.
 */
export function DashboardShell({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        toggleRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const newButton = (
    <Button
      className="w-full"
      render={<Link href="/dashboard/new" onClick={() => setOpen(false)} />}
    >
      <Plus />
      New distribution
    </Button>
  );

  return (
    <div className="min-h-dvh md:flex md:h-dvh md:items-center md:justify-center md:bg-surface-2/60 md:p-3 lg:p-4">
      <div className="md:flex md:h-full md:max-h-[1040px] md:w-full md:max-w-[1600px] md:gap-3 md:overflow-hidden md:rounded-3xl md:bg-background md:p-3 md:shadow-[0_24px_64px_-32px_rgba(70,56,190,0.25)]">
        <a
          href="#main"
          className="sr-only rounded-md bg-background px-3 py-2 text-sm focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50"
        >
          Skip to content
        </a>

        <aside className="hidden md:flex md:h-full md:w-[248px] md:shrink-0 md:flex-col">
          <div className="flex h-14 shrink-0 items-center pl-3">
            <Logo />
          </div>
          <nav aria-label="Dashboard" className="flex min-h-0 flex-1 flex-col gap-4 px-3 pt-2">
            {newButton}
            <DashboardNav />
          </nav>
          <div className="px-3 pt-3 pb-1">
            <div className="[&>div]:items-stretch">
              <ConnectWalletButton size="sm" />
            </div>
          </div>
        </aside>

        <header className="sticky top-0 z-30 border-b border-border bg-background md:hidden">
          <div className="flex h-14 items-center justify-between px-4">
            <Logo />
            <button
              ref={toggleRef}
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open}
              aria-controls="mobile-nav"
              className="inline-flex size-10 items-center justify-center rounded-2xl text-charcoal-muted hover:bg-light-purple hover:text-foreground"
            >
              {open ? <X className="size-5" /> : <Menu className="size-5" />}
              <span className="sr-only">{open ? "Close navigation" : "Open navigation"}</span>
            </button>
          </div>
          <nav
            id="mobile-nav"
            aria-label="Dashboard"
            hidden={!open}
            className="flex max-h-[calc(100dvh-3.5rem)] flex-col gap-4 overflow-y-auto border-t border-border px-3 py-3"
          >
            {newButton}
            <DashboardNav onNavigate={() => setOpen(false)} />
            <div className="border-t border-border-soft pt-3">
              <div className="[&>div]:items-stretch">
                <ConnectWalletButton size="sm" />
              </div>
            </div>
          </nav>
        </header>

        <div className="flex min-w-0 flex-1 flex-col md:h-full md:overflow-hidden md:rounded-2xl md:border md:border-border-soft md:bg-canvas">
          <NetworkBanner />
          <main
            id="main"
            className="min-w-0 flex-1 bg-canvas px-4 py-5 sm:px-6 md:overflow-y-auto xl:px-7"
          >
            <div className="mx-auto flex w-full max-w-[1100px] flex-col">{children}</div>
          </main>
        </div>
      </div>
    </div>
  );
}
