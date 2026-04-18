"use client";

import { useState, useEffect } from "react";
import { formatCents } from "@/lib/utils";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

interface PayoutEvent {
  id: string;
  title: string;
  status: string;
  totalRaisedCents: number;
  organizerProfile: { displayName: string; verified: boolean; payoutsEnabled: boolean };
}

export default function AdminPayoutsPage() {
  const [events, setEvents] = useState<PayoutEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState<string | null>(null);

  async function loadData() {
    const res = await fetch("/api/events?status=FUNDED,RELEASED");
    if (res.ok) {
      setEvents(await res.json());
    }
    setLoading(false);
  }

  useEffect(() => { loadData(); }, []);

  async function handleRelease(eventId: string) {
    setProcessing(eventId);
    try {
      const res = await fetch("/api/payouts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ eventId }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error);
      }
      toast.success("Payout released successfully");
      loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Release failed");
    } finally {
      setProcessing(null);
    }
  }

  async function handleApprove(eventId: string) {
    setProcessing(eventId);
    try {
      const res = await fetch("/api/payouts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ eventId, action: "approve" }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error);
      }
      toast.success("Payout approved");
      loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Approval failed");
    } finally {
      setProcessing(null);
    }
  }

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-10">
        <div className="animate-pulse h-64 bg-gray-200 rounded" />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Payout Management</h1>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Event</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Organizer</th>
                <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">Status</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Raised</th>
                <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {events.map((event) => (
                <tr key={event.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 text-sm font-medium text-gray-900">{event.title}</td>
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
                  <td className="px-4 py-3 text-center">
                    <div className="flex items-center gap-2 justify-center">
                      {event.status === "FUNDED" && (
                        <>
                          <Button
                            size="sm"
                            variant="outline"
                            loading={processing === event.id}
                            onClick={() => handleApprove(event.id)}
                          >
                            Approve
                          </Button>
                          <Button
                            size="sm"
                            loading={processing === event.id}
                            onClick={() => handleRelease(event.id)}
                          >
                            Release
                          </Button>
                        </>
                      )}
                      {event.status === "RELEASED" && (
                        <span className="text-xs text-green-600">Released</span>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {events.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-sm text-gray-500">
                    No events in payout queue.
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
