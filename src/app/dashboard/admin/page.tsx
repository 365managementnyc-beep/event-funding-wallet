import Link from "next/link";
import { requireAdmin } from "@/lib/auth-guard";
import { prisma } from "@/lib/db";
import { StatsCard } from "@/components/dashboard/stats-card";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

export default async function AdminDashboard() {
  await requireAdmin();

  const [eventCount, contributionCount, totalRaised, refundCount, disputeCount, pendingPayouts] =
    await Promise.all([
      prisma.event.count(),
      prisma.contribution.count({ where: { status: { in: ["PAID", "PENDING_RELEASE"] } } }),
      prisma.contribution.aggregate({
        where: { status: { in: ["PAID", "PENDING_RELEASE", "PARTIALLY_REFUNDED"] } },
        _sum: { amountCents: true },
      }),
      prisma.contributionRefund.count(),
      prisma.disputeCase.count({ where: { status: "OPEN" } }),
      prisma.event.count({
        where: { status: "FUNDED" },
      }),
    ]);

  const recentEvents = await prisma.event.findMany({
    orderBy: { createdAt: "desc" },
    take: 5,
    include: { organizerProfile: { select: { displayName: true } } },
  });

  const recentLogs = await prisma.adminActionLog.findMany({
    orderBy: { createdAt: "desc" },
    take: 10,
    include: { admin: { select: { name: true } } },
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Admin Dashboard</h1>
        <p className="text-gray-500 mt-1">Platform overview and management</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <StatsCard label="Events" value={eventCount} isCurrency={false} />
        <StatsCard label="Contributions" value={contributionCount} isCurrency={false} />
        <StatsCard label="Total Raised" value={totalRaised._sum.amountCents ?? 0} />
        <StatsCard label="Refunds" value={refundCount} isCurrency={false} />
        <StatsCard label="Open Disputes" value={disputeCount} isCurrency={false} />
        <StatsCard label="Payout Queue" value={pendingPayouts} isCurrency={false} />
      </div>

      {/* Navigation */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {[
          { label: "Events", href: "/dashboard/admin/events" },
          { label: "Contributions", href: "/dashboard/admin/contributions" },
          { label: "Refunds", href: "/dashboard/admin/refunds" },
          { label: "Payouts", href: "/dashboard/admin/payouts" },
          { label: "Disputes", href: "/dashboard/admin/disputes" },
        ].map((nav) => (
          <Link key={nav.href} href={nav.href}>
            <Card className="hover:shadow-md transition-shadow cursor-pointer">
              <CardContent className="py-6 text-center">
                <p className="font-semibold text-gray-900">{nav.label}</p>
                <p className="text-xs text-gray-500 mt-1">Manage →</p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Events */}
        <Card>
          <CardHeader>
            <h2 className="font-semibold text-gray-900">Recent Events</h2>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {recentEvents.map((e) => (
                <div key={e.id} className="flex items-center justify-between py-2">
                  <div>
                    <p className="text-sm font-medium text-gray-900">{e.title}</p>
                    <p className="text-xs text-gray-500">{e.organizerProfile.displayName}</p>
                  </div>
                  <span className="text-xs px-2 py-1 rounded-full bg-gray-100 text-gray-600">
                    {e.status}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Audit Log */}
        <Card>
          <CardHeader>
            <h2 className="font-semibold text-gray-900">Recent Admin Actions</h2>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {recentLogs.length > 0 ? (
                recentLogs.map((log) => (
                  <div key={log.id} className="py-2">
                    <p className="text-sm text-gray-900">
                      <span className="font-medium">{log.admin.name}</span> — {log.action}
                    </p>
                    <p className="text-xs text-gray-500">
                      {log.targetType}/{log.targetId}
                    </p>
                  </div>
                ))
              ) : (
                <p className="text-sm text-gray-500">No admin actions yet.</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
