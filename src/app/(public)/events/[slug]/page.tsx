import { notFound } from "next/navigation";
import { getPublicEvent } from "@/lib/services/events";
import { formatCents, percentFunded } from "@/lib/utils";
import { ProgressBar } from "@/components/ui/progress-bar";
import { StatusBadge } from "@/components/ui/badge";
import { ContributeForm } from "@/components/events/contribute-form";
import { differenceInDays, format } from "date-fns";

export default async function EventPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const event = await getPublicEvent(slug);
  if (!event) notFound();

  const percent = percentFunded(event.totalRaisedCents, event.targetAmount);
  const daysLeft = Math.max(0, differenceInDays(new Date(event.deadline), new Date()));
  const isLive = event.status === "LIVE";

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-8">
          {/* Cover Image */}
          <div className="aspect-video rounded-xl bg-gradient-to-br from-indigo-100 to-purple-100 overflow-hidden">
            {event.coverImage && (
              <img
                src={event.coverImage}
                alt={event.title}
                className="w-full h-full object-cover"
              />
            )}
          </div>

          {/* Event Details */}
          <div>
            <div className="flex items-center gap-3 mb-3">
              <StatusBadge status={event.status} />
              <span className="text-sm text-gray-500">{event.category}</span>
            </div>
            <h1 className="text-3xl font-bold text-gray-900">{event.title}</h1>
            <p className="mt-2 text-sm text-gray-500">
              by {event.organizerProfile.displayName}
              {event.organizerProfile.verified && (
                <span className="ml-1 text-green-600">✓ Verified</span>
              )}
            </p>
          </div>

          <div className="prose prose-gray max-w-none">
            <p className="text-gray-700 whitespace-pre-wrap leading-relaxed">{event.description}</p>
          </div>

          {/* Contributions */}
          {event.contributions.length > 0 && (
            <div>
              <h2 className="text-xl font-semibold text-gray-900 mb-4">Recent Contributions</h2>
              <div className="space-y-3">
                {event.contributions.map((c) => (
                  <div key={c.id} className="flex items-start gap-3 p-3 bg-white rounded-lg border border-gray-100">
                    <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 text-sm font-medium">
                      {c.anonymous ? "?" : (c.contributorName?.[0] ?? "A")}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-sm text-gray-900">
                          {c.anonymous ? "Anonymous" : (c.contributorName ?? "Supporter")}
                        </span>
                        <span className="text-sm text-indigo-600 font-medium">
                          {formatCents(c.amountCents)}
                        </span>
                      </div>
                      {c.message && (
                        <p className="text-sm text-gray-500 mt-1">{c.message}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          <div className="bg-white rounded-xl border border-gray-200 p-6 sticky top-24 space-y-6">
            <div>
              <p className="text-3xl font-bold text-gray-900">{formatCents(event.totalRaisedCents)}</p>
              <p className="text-sm text-gray-500">
                raised of {formatCents(event.targetAmount)} goal
              </p>
            </div>

            <ProgressBar percent={percent} />

            <div className="grid grid-cols-2 gap-4 text-center">
              <div className="p-3 bg-gray-50 rounded-lg">
                <p className="text-xl font-bold text-gray-900">{event.contributorCount}</p>
                <p className="text-xs text-gray-500">Contributors</p>
              </div>
              <div className="p-3 bg-gray-50 rounded-lg">
                <p className="text-xl font-bold text-gray-900">
                  {daysLeft > 0 ? daysLeft : 0}
                </p>
                <p className="text-xs text-gray-500">Days Left</p>
              </div>
            </div>

            <div className="text-sm text-gray-500 space-y-1">
              <p>Deadline: {format(new Date(event.deadline), "MMM d, yyyy")}</p>
              {event.eventDate && (
                <p>Event Date: {format(new Date(event.eventDate), "MMM d, yyyy")}</p>
              )}
            </div>

            {isLive ? (
              <ContributeForm
                eventId={event.id}
                eventTitle={event.title}
                eventSlug={event.slug}
              />
            ) : (
              <div className="text-center py-4">
                <p className="text-sm text-gray-500">
                  This event is no longer accepting contributions.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
