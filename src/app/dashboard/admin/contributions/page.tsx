"use client";

import { useState, useEffect } from "react";
import { formatCents } from "@/lib/utils";
import { StatusBadge } from "@/components/ui/badge";
import { RefundModal } from "@/components/dashboard/refund-modal";

interface Contribution {
  id: string;
  contributorName: string | null;
  contributorEmail: string | null;
  anonymous: boolean;
  amountCents: number;
  amountRefundedCents: number;
  status: string;
  createdAt: string;
  event: { title: string; slug: string };
}

export default function AdminContributionsPage() {
  const [contributions, setContributions] = useState<Contribution[]>([]);
  const [loading, setLoading] = useState(true);
  const [refundTarget, setRefundTarget] = useState<{
    id: string;
    maxCents: number;
  } | null>(null);

  async function loadData() {
    const res = await fetch("/api/contributions");
    if (res.ok) {
      const data = await res.json();
      setContributions(data);
    }
    setLoading(false);
  }

  useEffect(() => {
    loadData();
  }, []);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-10">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-48" />
          <div className="h-64 bg-gray-200 rounded" />
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">All Contributions</h1>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Contributor</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Event</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Amount</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Refunded</th>
                <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">Status</th>
                <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {contributions.map((c) => {
                const remaining = c.amountCents - c.amountRefundedCents;
                return (
                  <tr key={c.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-sm text-gray-900">
                      {c.anonymous ? "Anonymous" : (c.contributorName ?? c.contributorEmail ?? "—")}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-700">{c.event?.title}</td>
                    <td className="px-4 py-3 text-sm text-right font-medium">{formatCents(c.amountCents)}</td>
                    <td className="px-4 py-3 text-sm text-right text-red-600">
                      {c.amountRefundedCents > 0 ? formatCents(c.amountRefundedCents) : "—"}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <StatusBadge status={c.status} />
                    </td>
                    <td className="px-4 py-3 text-center">
                      {remaining > 0 && ["PAID", "PENDING_RELEASE", "PARTIALLY_REFUNDED"].includes(c.status) && (
                        <button
                          onClick={() => setRefundTarget({ id: c.id, maxCents: remaining })}
                          className="text-xs px-2 py-1 rounded bg-red-50 text-red-700 hover:bg-red-100"
                        >
                          Refund
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {refundTarget && (
        <RefundModal
          contributionId={refundTarget.id}
          maxRefundCents={refundTarget.maxCents}
          onClose={() => setRefundTarget(null)}
          onRefunded={() => {
            setRefundTarget(null);
            loadData();
          }}
        />
      )}
    </div>
  );
}
