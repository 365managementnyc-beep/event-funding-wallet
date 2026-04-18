import Link from "next/link";
import { getContribution } from "@/lib/services/contributions";
import { formatCents } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default async function SuccessPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ contribution?: string }>;
}) {
  const { slug } = await params;
  const { contribution: contributionId } = await searchParams;

  const contribution = contributionId ? await getContribution(contributionId) : null;

  return (
    <div className="min-h-[60vh] flex items-center justify-center px-4">
      <Card className="max-w-md w-full">
        <CardContent className="py-10 text-center space-y-6">
          <div className="mx-auto w-16 h-16 rounded-full bg-green-100 flex items-center justify-center">
            <svg className="w-8 h-8 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          </div>

          <div>
            <h1 className="text-2xl font-bold text-gray-900">Thank you!</h1>
            <p className="mt-2 text-gray-500">Your contribution has been received.</p>
          </div>

          {contribution && (
            <div className="bg-gray-50 rounded-lg p-4 space-y-2">
              <p className="text-sm text-gray-500">Amount</p>
              <p className="text-2xl font-bold text-gray-900">
                {formatCents(contribution.amountCents)}
              </p>
              {contribution.event && (
                <p className="text-sm text-gray-500">
                  for <span className="font-medium">{contribution.event.title}</span>
                </p>
              )}
            </div>
          )}

          <div className="space-y-3">
            <Link href={`/events/${slug}`}>
              <Button variant="primary" className="w-full">
                Back to Event
              </Button>
            </Link>
            <Link href="/">
              <Button variant="ghost" className="w-full">
                Browse More Events
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
