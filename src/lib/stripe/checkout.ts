import { stripe } from "./client";

interface CreateCheckoutParams {
  eventId: string;
  eventTitle: string;
  amountCents: number;
  contributorEmail?: string;
  idempotencyKey: string;
  successUrl: string;
  cancelUrl: string;
  metadata?: Record<string, string>;
}

export async function createCheckoutSession({
  eventId,
  eventTitle,
  amountCents,
  contributorEmail,
  idempotencyKey,
  successUrl,
  cancelUrl,
  metadata = {},
}: CreateCheckoutParams) {
  return stripe.checkout.sessions.create(
    {
      mode: "payment",
      payment_method_types: ["card"],
      line_items: [
        {
          price_data: {
            currency: "usd",
            unit_amount: amountCents,
            product_data: {
              name: `Contribution to: ${eventTitle}`,
            },
          },
          quantity: 1,
        },
      ],
      ...(contributorEmail ? { customer_email: contributorEmail } : {}),
      success_url: successUrl,
      cancel_url: cancelUrl,
      metadata: {
        eventId,
        idempotencyKey,
        ...metadata,
      },
    },
    { idempotencyKey }
  );
}
