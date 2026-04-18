# Event Funding Wallet

A wallet-based event funding system with Airbnb-style controlled payouts, goal-based fundraising, and full refund support. Built with Next.js 15, TypeScript, Prisma, Stripe Connect, and Tailwind CSS.

## Tech Stack

- **Framework**: Next.js 15 (App Router)
- **Language**: TypeScript
- **Database**: PostgreSQL + Prisma ORM
- **Auth**: NextAuth v5 (credentials + Google OAuth)
- **Payments**: Stripe (Connect, Checkout, Refunds)
- **Styling**: Tailwind CSS v4
- **Forms**: React Hook Form + Zod validation
- **Architecture**: Server-first with minimal client state

## Setup

### Prerequisites

- Node.js 18+
- PostgreSQL database
- Stripe account with Connect enabled
- (Optional) Google OAuth credentials

### 1. Clone and install

```bash
cd event-funding-wallet
npm install
```

### 2. Environment variables

```bash
cp .env.example .env
```

Fill in all values in `.env`:

| Variable | Description |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `NEXTAUTH_URL` | App URL (http://localhost:3000 for local) |
| `NEXTAUTH_SECRET` | Random secret: `openssl rand -base64 32` |
| `GOOGLE_CLIENT_ID` | Google OAuth client ID (optional) |
| `GOOGLE_CLIENT_SECRET` | Google OAuth client secret (optional) |
| `STRIPE_SECRET_KEY` | Stripe secret key (sk_test_...) |
| `STRIPE_PUBLISHABLE_KEY` | Stripe publishable key (pk_test_...) |
| `STRIPE_WEBHOOK_SECRET` | Stripe webhook signing secret (whsec_...) |
| `NEXT_PUBLIC_APP_URL` | Public app URL |
| `CRON_SECRET` | Secret for cron endpoint auth |

### 3. Database setup

```bash
# Generate Prisma client
npx prisma generate

# Push schema to database (development)
npx prisma db push

# Or run migrations (production)
npx prisma migrate dev --name init

# Seed sample data
npx prisma db seed
```

### 4. Run development server

```bash
npm run dev
```

App runs at [http://localhost:3000](http://localhost:3000).

### 5. Stripe webhook testing

Install [Stripe CLI](https://stripe.com/docs/stripe-cli), then:

```bash
stripe login
stripe listen --forward-to localhost:3000/api/webhooks/stripe
```

Copy the webhook signing secret (`whsec_...`) to your `.env` as `STRIPE_WEBHOOK_SECRET`.

## Seed Accounts

After running `npx prisma db seed`:

| Role | Email | Password |
|---|---|---|
| Admin | admin@eventfundingwallet.com | admin123456 |
| Organizer | organizer@example.com | organizer123 |
| Contributor | contributor@example.com | contributor123 |

## Testing Flows

### Event Funding Flow

1. Log in as organizer (organizer@example.com)
2. Go to Dashboard → New Event
3. Fill in event details, create event
4. Publish the event
5. Open event public page
6. Contribute as a guest or contributor
7. Complete Stripe Checkout (use test card 4242 4242 4242 4242)
8. Verify contribution appears on event page + organizer dashboard

### Full Refund Flow

1. Log in as admin (admin@eventfundingwallet.com)
2. Go to Admin → Contributions
3. Click "Refund" on a contribution
4. Click "Full Refund"
5. Verify refund appears in Refund History and Ledger

### Partial Refund Flow

1. Log in as admin
2. Go to Admin → Contributions
3. Click "Refund" on a contribution
4. Enter a partial amount and select reason
5. Click "Partial Refund"
6. Verify contribution now shows "Partially Refunded" status
7. Repeat to issue additional partial refunds (up to remaining amount)

### Payout Release Flow

1. Ensure event has reached its funding goal (status = FUNDED)
2. Log in as admin
3. Go to Admin → Payouts
4. Click "Approve" then "Release" on an event
5. Verify payout record created and event status changes to RELEASED

### Auto-Refund on Failed Goal

1. Create an event with a short deadline
2. Let deadline pass without reaching goal
3. Trigger cron check:  
   ```bash
   curl -X POST http://localhost:3000/api/cron/check-deadlines \
     -H "Authorization: Bearer YOUR_CRON_SECRET"
   ```
4. Verify event marked as FAILED and all contributions auto-refunded

## Project Structure

```
src/
├── app/
│   ├── (auth)/          # Login, register pages
│   ├── (public)/        # Public event pages
│   ├── dashboard/
│   │   ├── organizer/   # Organizer dashboard + event management
│   │   └── admin/       # Admin dashboard (events, contributions, refunds, payouts, disputes)
│   ├── api/
│   │   ├── auth/        # NextAuth route handler
│   │   ├── webhooks/    # Stripe webhook handler
│   │   ├── stripe/      # Connect onboarding + checkout
│   │   ├── events/      # Event listing API
│   │   ├── contributions/ # Contribution listing API
│   │   ├── refunds/     # Refund processing API
│   │   ├── payouts/     # Payout release API
│   │   ├── admin/       # Admin actions API
│   │   └── cron/        # Cron job endpoints
│   ├── actions/         # Server actions (auth, events)
│   ├── layout.tsx
│   └── page.tsx         # Landing page
├── components/
│   ├── ui/              # Button, Input, Card, Badge, ProgressBar, etc.
│   ├── events/          # EventCard, ContributeForm
│   ├── dashboard/       # StatsCard, LedgerTable, RefundModal
│   ├── forms/           # CreateEventForm
│   └── layout/          # Navbar, Footer
├── lib/
│   ├── auth.ts          # NextAuth config
│   ├── auth-guard.ts    # Route protection helpers
│   ├── db.ts            # Prisma client singleton
│   ├── utils.ts         # Currency formatting, cn(), etc.
│   ├── stripe/          # Stripe client, Connect, Checkout, Refunds
│   ├── services/        # Business logic (events, contributions, refunds, payouts, ledger, automation)
│   └── validators/      # Zod schemas
└── types/               # TypeScript declarations
```

## Key Concepts

### Internal Ledger
Every money movement creates an immutable ledger entry. The database ledger is the **source of truth** for all balances — not Stripe.

### Controlled Payouts
Funds are never automatically available to organizers. Release requires:
- Organizer verification
- Stripe Connect onboarding complete
- Release rule satisfied (goal hit, date reached, admin approval, or event completed)

### Refund Safety
- Partial refunds tracked against remaining refundable amount
- Over-refunding prevented at service layer
- Platform fees proportionally refunded
- Full audit trail in ledger and refund history

## Prisma Studio

Browse your database visually:

```bash
npx prisma studio
```

## License

Private — All rights reserved.
