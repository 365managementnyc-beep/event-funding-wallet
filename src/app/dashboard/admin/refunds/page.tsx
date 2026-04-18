import { requireAdmin } from "@/lib/auth-guard";
import { prisma } from "@/lib/db";
import { formatCents } from "@/lib/utils";
import { StatusBadge } from "@/components/ui/badge";
import { format } from "date-fns";

export default async function AdminRefundsPage() {
  await requireAdmin();

  const refunds = await prisma.contributionRefund.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      contribution: {
        select: {
          contributorName: true,
          contributorEmail: true,
          amountCents: true,
          event: { select: { title: true } },
        },
      },
    },
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Refund History</h1>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Event</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Contributor</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Original</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Refund</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Reason</th>
                <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {refunds.map((r) => (
                <tr key={r.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 text-sm text-gray-500">
                    {format(new Date(r.createdAt), "MMM d, yyyy")}
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-700">
                    {r.contribution.event.title}
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-700">
                    {r.contribution.contributorName ?? r.contribution.contributorEmail ?? "—"}
                  </td>
                  <td className="px-4 py-3 text-sm text-right">
                    {formatCents(r.contribution.amountCents)}
                  </td>
                  <td className="px-4 py-3 text-sm text-right font-medium text-red-600">
                    {formatCents(r.amountCents)}
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-500">
                    {r.reason.replace(/_/g, " ")}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <StatusBadge status={r.status.toUpperCase()} />
                  </td>
                </tr>
              ))}
              {refunds.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-sm text-gray-500">
                    No refunds processed yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
