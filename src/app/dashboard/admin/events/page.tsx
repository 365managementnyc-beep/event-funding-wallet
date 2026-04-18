import { requireAdmin } from "@/lib/auth-guard";
import { prisma } from "@/lib/db";
import { formatCents } from "@/lib/utils";
import { StatusBadge } from "@/components/ui/badge";
import { format } from "date-fns";
import Link from "next/link";

export default async function AdminEventsPage() {
  await requireAdmin();

  const events = await prisma.event.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      organizerProfile: { select: { displayName: true, verified: true } },
    },
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">All Events</h1>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Event</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Organizer</th>
                <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">Status</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Raised</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Goal</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Deadline</th>
                <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {events.map((event) => (
                <tr key={event.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <Link href={`/events/${event.slug}`} className="text-sm font-medium text-indigo-600 hover:text-indigo-800">
                      {event.title}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-700">
                    {event.organizerProfile.displayName}
                    {event.organizerProfile.verified && <span className="text-green-600 ml-1">✓</span>}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <StatusBadge status={event.status} />
                  </td>
                  <td className="px-4 py-3 text-sm text-right font-medium">
                    {formatCents(event.totalRaisedCents)}
                  </td>
                  <td className="px-4 py-3 text-sm text-right text-gray-500">
                    {formatCents(event.targetAmount)}
                  </td>
                  <td className="px-4 py-3 text-sm text-right text-gray-500">
                    {format(new Date(event.deadline), "MMM d, yyyy")}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <AdminEventActions eventId={event.id} status={event.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function AdminEventActions({ eventId, status }: { eventId: string; status: string }) {
  return (
    <div className="flex items-center gap-1 justify-center">
      {status === "LIVE" && (
        <form action={async () => {
          "use server";
          await fetch(`${process.env.NEXT_PUBLIC_APP_URL}/api/admin`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action: "review_event", eventId }),
          });
        }}>
          <button type="submit" className="text-xs px-2 py-1 rounded bg-yellow-50 text-yellow-700 hover:bg-yellow-100">
            Review
          </button>
        </form>
      )}
      {["LIVE", "FUNDED"].includes(status) && (
        <form action={async () => {
          "use server";
          await fetch(`${process.env.NEXT_PUBLIC_APP_URL}/api/admin`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action: "cancel_event", eventId }),
          });
        }}>
          <button type="submit" className="text-xs px-2 py-1 rounded bg-red-50 text-red-700 hover:bg-red-100">
            Cancel
          </button>
        </form>
      )}
    </div>
  );
}
