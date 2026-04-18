import Link from "next/link";
import { requireOrganizer } from "@/lib/auth-guard";
import { prisma } from "@/lib/db";
import { getEventFinancials } from "@/lib/services/ledger";
import { EventCard } from "@/components/events/event-card";
import { StatsCard } from "@/components/dashboard/stats-card";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

export default async function OrganizerDashboard() {
  const session = await requireOrganizer();

  const profile = await prisma.organizerProfile.findUnique({
    where: { userId: session.user.id },
    include: {
      events: {
        include: { eventGoal: true },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!profile) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-10">
        <EmptyState
          title="No organizer profile"
          description="Please complete your organizer setup."
        />
      </div>
    );
  }

  // Aggregate financials across all events
  let totalRaised = 0;
  let totalPending = 0;
  let totalReleased = 0;
  let totalRefunded = 0;

  for (const event of profile.events) {
    const financials = await getEventFinancials(event.id);
    if (financials) {
      totalRaised += financials.totalRaised;
      totalPending += financials.pendingContributions;
      totalReleased += financials.totalReleased;
      totalRefunded += financials.totalRefunded;
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Organizer Dashboard</h1>
          <p className="text-gray-500 mt-1">
            Welcome back, {profile.displayName}
            {!profile.stripeOnboardingComplete && (
              <span className="text-amber-600 ml-2">⚠ Complete Stripe setup to receive payouts</span>
            )}
          </p>
        </div>
        <div className="flex gap-3">
          {!profile.stripeOnboardingComplete && (
            <StripeConnectButton />
          )}
          <Link href="/dashboard/organizer/events/new">
            <Button>+ New Event</Button>
          </Link>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard label="Total Raised" value={totalRaised} />
        <StatsCard label="Pending Contributions" value={totalPending} />
        <StatsCard label="Released Funds" value={totalReleased} />
        <StatsCard label="Refunded" value={totalRefunded} />
      </div>

      {/* Events */}
      <div>
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Your Events</h2>
        {profile.events.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {profile.events.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>
        ) : (
          <EmptyState
            title="No events yet"
            description="Create your first event to start fundraising."
            action={
              <Link href="/dashboard/organizer/events/new">
                <Button>Create Your First Event</Button>
              </Link>
            }
          />
        )}
      </div>
    </div>
  );
}

function StripeConnectButton() {
  return (
    <form
      action={async () => {
        "use server";
        // This triggers the connect flow client-side
      }}
    >
      <a
        href="#"
        onClick={async (e) => {
          e.preventDefault();
        }}
        className="inline-flex items-center px-4 py-2 border border-amber-300 rounded-lg text-sm font-medium text-amber-700 bg-amber-50 hover:bg-amber-100"
      >
        Complete Stripe Setup
      </a>
    </form>
  );
}
