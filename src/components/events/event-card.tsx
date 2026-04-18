import Link from "next/link";
import { formatCents, percentFunded } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";
import { ProgressBar } from "@/components/ui/progress-bar";
import { StatusBadge } from "@/components/ui/badge";
import { differenceInDays } from "date-fns";

interface EventCardProps {
  event: {
    id: string;
    slug: string;
    title: string;
    category: string;
    status: string;
    targetAmount: number;
    totalRaisedCents: number;
    contributorCount: number;
    deadline: Date;
    coverImage?: string | null;
  };
}

export function EventCard({ event }: EventCardProps) {
  const percent = percentFunded(event.totalRaisedCents, event.targetAmount);
  const daysLeft = Math.max(0, differenceInDays(new Date(event.deadline), new Date()));

  return (
    <Link href={`/events/${event.slug}`}>
      <Card className="hover:shadow-md transition-shadow cursor-pointer overflow-hidden">
        <div className="aspect-video bg-gradient-to-br from-indigo-100 to-purple-100 relative">
          {event.coverImage && (
            <img
              src={event.coverImage}
              alt={event.title}
              className="w-full h-full object-cover"
            />
          )}
          <div className="absolute top-3 right-3">
            <StatusBadge status={event.status} />
          </div>
        </div>
        <CardContent className="space-y-3">
          <div>
            <p className="text-xs text-indigo-600 font-medium uppercase tracking-wide">
              {event.category}
            </p>
            <h3 className="font-semibold text-gray-900 mt-1 line-clamp-2">{event.title}</h3>
          </div>
          <ProgressBar percent={percent} />
          <div className="flex items-center justify-between text-sm text-gray-500">
            <span>
              <span className="font-semibold text-gray-900">
                {formatCents(event.totalRaisedCents)}
              </span>{" "}
              raised of {formatCents(event.targetAmount)}
            </span>
          </div>
          <div className="flex items-center justify-between text-xs text-gray-400">
            <span>{event.contributorCount} contributors</span>
            <span>{daysLeft > 0 ? `${daysLeft} days left` : "Deadline passed"}</span>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
