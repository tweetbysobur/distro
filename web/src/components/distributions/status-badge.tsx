import { Status, type StatusTone } from "@/components/ui/status";

/**
 * Distribution status as plain text with a dot. The word carries the meaning;
 * the dot colour only names the payment state (never decoration), so the
 * state survives a grayscale screenshot.
 */
const STATUS: Record<string, { label: string; tone: StatusTone; live?: boolean }> = {
  draft: { label: "Draft", tone: "idle" },
  submitted: { label: "In flight", tone: "active", live: true },
  ready: { label: "Ready to fund", tone: "idle" },
  funded: { label: "Scheduled", tone: "active" },
  executing: { label: "Executing", tone: "active", live: true },
  cancelled: { label: "Cancelled", tone: "idle" },
  completed: { label: "Completed", tone: "success" },
  partially_completed: { label: "Partial", tone: "warning" },
  failed: { label: "Failed", tone: "danger" },
};

export function StatusBadge({ status, count }: { status: string; count?: number }) {
  const s = STATUS[status] ?? { label: status, tone: "idle" as const };
  return (
    <Status tone={s.tone} live={s.live}>
      {s.label}
      {count !== undefined && count > 0 ? ` · ${count} failed` : null}
    </Status>
  );
}
