"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { History, Layers, ListChecks, Settings, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

const ITEMS: { href: string; label: string; icon: LucideIcon }[] = [
  { href: "/dashboard", label: "Distributions", icon: ListChecks },
  { href: "/dashboard/history", label: "History", icon: History },
  { href: "/dashboard/templates", label: "Templates", icon: Layers },
  { href: "/dashboard/settings", label: "Settings", icon: Settings },
];

// "/dashboard" is a prefix of every route here, so its match excludes the
// other items' subtrees. Detail pages and "/dashboard/new" belong to
// Distributions.
const OTHER_PREFIXES = ITEMS.filter((i) => i.href !== "/dashboard").map((i) => i.href);

export function DashboardNav({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();

  return (
    <ul className="flex flex-col gap-0.5">
      {ITEMS.map((item) => {
        const active =
          item.href === "/dashboard"
            ? pathname === "/dashboard" || !OTHER_PREFIXES.some((p) => pathname.startsWith(p))
            : pathname.startsWith(item.href);
        const Icon = item.icon;
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex min-h-10 items-center gap-3 rounded-2xl px-3 text-sm transition-colors",
                active
                  ? "bg-light-purple font-medium text-primary-text"
                  : "text-charcoal-muted hover:bg-light-purple/60 hover:text-foreground",
              )}
            >
              <Icon className="size-4 shrink-0" aria-hidden />
              {item.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
