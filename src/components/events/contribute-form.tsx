"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/form-fields";

interface ContributeFormProps {
  eventId: string;
  eventTitle: string;
  eventSlug: string;
}

export function ContributeForm({ eventId, eventTitle, eventSlug }: ContributeFormProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [amount, setAmount] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [anonymous, setAnonymous] = useState(false);

  const presetAmounts = [25, 50, 100, 250, 500];

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const numAmount = parseFloat(amount);
    if (!numAmount || numAmount < 1) {
      toast.error("Please enter a valid amount (minimum $1)");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventId,
          amount: numAmount,
          name: anonymous ? undefined : name,
          email,
          anonymous,
          message,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Checkout failed");

      if (data.checkoutUrl) {
        window.location.href = data.checkoutUrl;
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-3">
          Choose an amount
        </label>
        <div className="grid grid-cols-5 gap-2 mb-3">
          {presetAmounts.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => setAmount(preset.toString())}
              className={`py-2 px-3 rounded-lg border text-sm font-medium transition-colors ${
                amount === preset.toString()
                  ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                  : "border-gray-300 text-gray-700 hover:bg-gray-50"
              }`}
            >
              ${preset}
            </button>
          ))}
        </div>
        <Input
          type="number"
          min="1"
          step="0.01"
          placeholder="Or enter custom amount"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
        />
      </div>

      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <input
            type="checkbox"
            id="anonymous"
            checked={anonymous}
            onChange={(e) => setAnonymous(e.target.checked)}
            className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
          />
          <label htmlFor="anonymous" className="text-sm text-gray-700">
            Contribute anonymously
          </label>
        </div>

        {!anonymous && (
          <Input
            label="Your name (displayed on the event page)"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Jane Doe"
          />
        )}

        <Input
          label="Email (for receipt)"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
        />

        <Textarea
          label="Leave a message (optional)"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Best wishes for the event!"
          rows={3}
        />
      </div>

      <Button type="submit" size="lg" className="w-full" loading={loading}>
        {amount ? `Contribute $${amount}` : "Contribute"}
      </Button>

      <p className="text-xs text-gray-400 text-center">
        You&apos;ll be redirected to Stripe to complete payment securely.
      </p>
    </form>
  );
}
