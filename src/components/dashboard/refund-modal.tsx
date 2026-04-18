"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/form-fields";

interface RefundModalProps {
  contributionId: string;
  maxRefundCents: number;
  onClose: () => void;
  onRefunded: () => void;
}

const REFUND_REASONS = [
  { value: "GOAL_NOT_REACHED", label: "Goal Not Reached" },
  { value: "ORGANIZER_CANCELED", label: "Organizer Canceled" },
  { value: "DUPLICATE_CONTRIBUTION", label: "Duplicate Contribution" },
  { value: "REDUCED_SCOPE", label: "Reduced Scope" },
  { value: "GOODWILL_ADJUSTMENT", label: "Goodwill Adjustment" },
  { value: "ADMIN_APPROVED", label: "Admin Approved" },
  { value: "OTHER", label: "Other" },
];

export function RefundModal({
  contributionId,
  maxRefundCents,
  onClose,
  onRefunded,
}: RefundModalProps) {
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("ADMIN_APPROVED");
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);

  const maxDollars = maxRefundCents / 100;

  async function handleRefund(full: boolean) {
    const amountCents = full ? maxRefundCents : Math.round(parseFloat(amount) * 100);

    if (!full && (!amountCents || amountCents <= 0 || amountCents > maxRefundCents)) {
      toast.error(`Enter a valid amount (max $${maxDollars.toFixed(2)})`);
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/refunds", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contributionId,
          amountCents: full ? maxRefundCents : amountCents,
          reason,
          reasonNote: note || undefined,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Refund failed");
      }

      toast.success(full ? "Full refund processed" : "Partial refund processed");
      onRefunded();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Refund failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-gray-900">Process Refund</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-500">
            ✕
          </button>
        </div>

        <p className="text-sm text-gray-500">
          Maximum refundable: <span className="font-medium">${maxDollars.toFixed(2)}</span>
        </p>

        <Select
          label="Reason"
          options={REFUND_REASONS}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />

        <Input
          label="Partial refund amount ($)"
          type="number"
          min="0.01"
          step="0.01"
          max={maxDollars}
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder={`Max $${maxDollars.toFixed(2)}`}
        />

        <Input
          label="Note (optional)"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Reason details"
        />

        <div className="flex gap-3">
          <Button
            variant="danger"
            onClick={() => handleRefund(true)}
            loading={loading}
            className="flex-1"
          >
            Full Refund
          </Button>
          <Button
            variant="primary"
            onClick={() => handleRefund(false)}
            loading={loading}
            className="flex-1"
            disabled={!amount}
          >
            Partial Refund
          </Button>
        </div>

        <Button variant="ghost" onClick={onClose} className="w-full">
          Cancel
        </Button>
      </div>
    </div>
  );
}
