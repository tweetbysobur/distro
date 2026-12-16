import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { StatusBadge } from "@/components/distributions/status-badge";
import { formatAmount } from "@/lib/recipients/format";

type Row = {
  id: string;
  name: string;
  tokenSymbol: string;
  tokenDecimals: number;
  recipientCount: number;
  totalAmount: string;
  status: string;
  createdAt: string | Date;
};

/**
 * One table for the dashboard and the history page. Every row is a link;
 * amounts are tabular so the column lines up.
 */
export function DistributionTable({ rows }: { rows: Row[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="text-left text-xs font-medium text-muted-foreground">
          <tr>
            <th className="px-5 py-2.5 font-medium">Name</th>
            <th className="hidden px-4 py-2.5 font-medium sm:table-cell">Token</th>
            <th className="hidden px-4 py-2.5 text-right font-medium sm:table-cell">Recipients</th>
            <th className="px-4 py-2.5 text-right font-medium">Total</th>
            <th className="px-4 py-2.5 font-medium">Status</th>
            <th className="hidden px-4 py-2.5 font-medium md:table-cell">Created</th>
            <th className="w-8 px-3 py-2.5" aria-hidden />
          </tr>
        </thead>
        <tbody>
          {rows.map((d) => (
            <tr
              key={d.id}
              className="group relative border-t border-border-soft transition-colors hover:bg-light-purple/50"
            >
              <td className="px-5 py-3">
                <Link
                  href={`/dashboard/${d.id}`}
                  className="font-medium outline-none after:absolute after:inset-0 after:content-[''] focus-visible:underline"
                >
                  {d.name}
                </Link>
              </td>
              <td className="num hidden px-4 py-3 font-mono text-xs text-muted-foreground sm:table-cell">
                {d.tokenSymbol}
              </td>
              <td className="num hidden px-4 py-3 text-right font-mono sm:table-cell">
                {d.recipientCount}
              </td>
              <td className="num px-4 py-3 text-right font-mono">
                {formatAmount(BigInt(d.totalAmount), d.tokenDecimals)}
              </td>
              <td className="px-4 py-3">
                <StatusBadge status={d.status} />
              </td>
              <td className="hidden px-4 py-3 text-muted-foreground md:table-cell">
                {new Date(d.createdAt).toLocaleDateString()}
              </td>
              <td className="px-3 py-3 text-right">
                <ChevronRight className="ml-auto size-4 text-muted-foreground/50 transition-colors group-hover:text-primary-text" />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
