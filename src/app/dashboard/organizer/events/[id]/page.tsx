import { notFound } from "next/navigation";
import { requireOrganizer } from "@/lib/auth-guard";
import { prisma } from "@/lib/db";
import { getEventFinancials, getEventLedger } from "@/lib/services/ledger";
import { formatCents, percentFunded } from "@/lib/utils";
import { StatsCard } from "@/components/dashboard/stats-card";
import { LedgerTable } from "@/components/dashboard/ledger-table";
import { ProgressBar } from "@/components/ui/progress-bar";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { publishEventAction } from "@/app/actions/events";
import { format, differenceInDays } from "date-fns";

export default async function EventDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requireOrganizer();
  const { id } = await params;

  const profile = await prisma.organizerProfile.findUnique({
    where: { userId: session.user.id },
  });

  const event = await prisma.event.findFirst({
    where: { id, organizerProfileId: profile?.id },
    include: {
      eventGoal: true,
      contributions: {
        orderBy: { createdAt: "desc" },
        take: 20,
        include: { refunds: true },
      },
    },
  });

  if (!event) notFound();

  const financials = await getEventFinancials(event.id);
  const ledger = await getEventLedger(event.id);
  const percent = percentFunded(event.totalRaisedCents, event.targetAmount);
  const daysLeft = Math.max(0, differenceInDays(new Date(event.deadline), new Date()));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-gray-900">{event.title}</h1>
            <StatusBadge status={event.status} />
          </div>
          <p className="text-sm text-gray-500 mt-1">
            {event.category} · Created {format(new Date(event.createdAt), "MMM d, yyyy")}
          </p>
        </div>
        {event.status === "DRAFT" && (
          <form action={async () => {
            "use server";
            await publishEventAction(event.id);
          }}>
            <Button type="submit">Publish Event</Button>
          </form>
        )}
      </div>

      {/* Progress */}
      <div className="bg-white p-6 rounded-xl border border-gray-200 space-y-4">
        <div className="flex items-end justify-between">
          <div>
            <p className="text-3xl font-bold text-gray-900">{formatCents(event.totalRaisedCents)}</p>
            <p className="text-sm text-gray-500">of {formatCents(event.targetAmount)} goal</p>
          </div>
          <div className="text-right">
            <p className="text-lg font-semibold text-gray-900">{event.contributorCount}</p>
            <p className="text-sm text-gray-500">contributors</p>
          </div>
          <div className="text-right">
            <p className="text-lg font-semibold text-gray-900">{daysLeft}</p>
            <p className="text-sm text-gray-500">days left</p>
          </div>
        </div>
        <ProgressBar percent={percent} />
      </div>

      {/* Financials */}
      {financials && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatsCard label="Total Raised" value={financials.totalRaised} />
          <StatsCard label="Available to Release" value={financials.availableToRelease} />
          <StatsCard label="Released Funds" value={financials.totalReleased} />
          <StatsCard label="Refunded" value={financials.totalRefunded} />
        </div>
      )}

      {/* Contributions */}
      <div className="bg-white rounded-xl border border-gray-200">
        <div className="px-6 py-4 border-b border-gray-100">
          <h2 className="text-lg font-semibold text-gray-900">Contributions</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Contributor</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Amount</th>
                <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">Status</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {event.contributions.map((c) => (
                <tr key={c.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 text-sm text-gray-900">
                    {c.anonymous ? "Anonymous" : (c.contributorName ?? "Supporter")}
                  </td>
                  <td className="px-4 py-3 text-sm text-right font-medium text-gray-900">
                    {formatCents(c.amountCents)}
                    {c.amountRefundedCents > 0 && (
                      <span className="text-red-500 text-xs ml-1">
                        (-{formatCents(c.amountRefundedCents)})
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <StatusBadge status={c.status} />
                  </td>
                  <td className="px-4 py-3 text-sm text-right text-gray-500">
                    {format(new Date(c.createdAt), "MMM d, yyyy")}
                  </td>
                </tr>
              ))}
              {event.contributions.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-sm text-gray-500">
                    No contributions yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Ledger */}
      <div className="bg-white rounded-xl border border-gray-200">
        <div className="px-6 py-4 border-b border-gray-100">
          <h2 className="text-lg font-semibold text-gray-900">Ledger History</h2>
        </div>
        <LedgerTable entries={ledger} />
      </div>
    </div>
  );
}
