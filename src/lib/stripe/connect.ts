import { stripe } from "./client";

export async function createConnectAccount(email: string) {
  return stripe.accounts.create({
    type: "express",
    email,
    capabilities: {
      transfers: { requested: true },
    },
    settings: {
      payouts: {
        schedule: { interval: "manual" },
      },
    },
  });
}

export async function createAccountLink(accountId: string, returnUrl: string, refreshUrl: string) {
  return stripe.accountLinks.create({
    account: accountId,
    refresh_url: refreshUrl,
    return_url: returnUrl,
    type: "account_onboarding",
  });
}

export async function getAccountStatus(accountId: string) {
  const account = await stripe.accounts.retrieve(accountId);
  return {
    chargesEnabled: account.charges_enabled,
    payoutsEnabled: account.payouts_enabled,
    detailsSubmitted: account.details_submitted,
  };
}

export async function createTransfer(
  amountCents: number,
  destinationAccountId: string,
  eventId: string,
) {
  return stripe.transfers.create({
    amount: amountCents,
    currency: "usd",
    destination: destinationAccountId,
    metadata: { eventId },
  });
}

export async function reverseTransfer(transferId: string, amountCents?: number) {
  return stripe.transfers.createReversal(transferId, {
    ...(amountCents ? { amount: amountCents } : {}),
  });
}
