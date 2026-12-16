import type { ReactNode } from "react";
import { DashboardShell } from "@/components/layout/dashboard-shell";

/**
 * Dashboard shell. Access is enforced by middleware (src/middleware.ts) before
 * this ever renders; the layout only provides chrome.
 */
export default function DashboardLayout({ children }: { children: ReactNode }) {
  return <DashboardShell>{children}</DashboardShell>;
}
