# Paymock

Multi-tenant payment acquiring sandbox built on **Cloudflare Workers**, **Cloudflare D1**, and **Next.js 15**.

Paymock provides an Acquiring API-compatible sandbox so developers can test checkout flows, partial and full refunds, HMAC-signed webhooks with replay protection, and AI-assisted workflows via MCP—without connecting to a real bank.

**Production URL:** `https://paymock.ihorpelykh.com`

---

## Features

- **Acquiring API compatibility** — create invoices, inspect status, handle full and partial refunds, and expire unpaid invoices.
- **Multi-tenant dashboard** — manage isolated projects with per-project merchant tokens (`pmk_live_...`), analytics, invoice history, and webhook logs.
- **Interactive checkout (`/pay/:invoiceId`)** — responsive dark/light checkout UI with basket breakdown, expiration countdown, and Stripe-style test card scenario chips (`Success`, `Insufficient Funds`, `Expired Card`, `Processing 3s`).
- **True partial refunds** — `POST /api/merchant/invoice/cancel` validates refundable balance from existing `cancelList`, keeps status `success` with updated `finalAmount` on partial refunds, and transitions to `reversed` (`finalAmount: 0`) when fully refunded.
- **Signed webhooks with replay protection** — every webhook includes `X-Paymock-Timestamp` and `X-Paymock-Signature` (`sha256=` HMAC-SHA256 of `${timestamp}.${body}`), SSRF filtering, redirect cap, response size cap, and a **Test Webhook** button in project settings (`test.ping`).
- **Developer snippet export** — copyable `cURL` and `TypeScript (fetch)` snippets inside the invoice details modal.
- **MCP server** — Model Context Protocol endpoint (`/api/mcp`) and CLI for Cursor, Claude Desktop, Windsurf, and other MCP clients using Personal Access Tokens (`pmk_usr_...`).
- **Demo mode** — read-only/simulated sandbox routes under `/demo` for instant exploration.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Framework | Next.js 15 (App Router), React 19, TypeScript |
| Edge Runtime | Cloudflare Workers (`@opennextjs/cloudflare`) |
| Database | Cloudflare D1 (SQLite) + Drizzle ORM |
| Auth | Clerk (`@clerk/nextjs`, `@clerk/backend`) + hashed API tokens |
| Styling | Tailwind CSS v4, Radix UI, Lucide & Tabler icons |
| Validation | Zod |
| AI Integration | `@modelcontextprotocol/sdk` |

---

## Quick Start

### 1. Install dependencies

```bash
pnpm install
```

### 2. Configure environment

```bash
cp .env.example .env.local
```

Fill in the placeholder values in `.env.local`. Never commit real credentials, account IDs, or database UUIDs.

### 3. Initialize local D1 database

```bash
pnpm db:init:local
```

### 4. Start development server

```bash
pnpm dev
```

Open [http://localhost:8788](http://localhost:8788).

### 5. Optional: seed demo tenant

```bash
pnpm db:seed:demo
```

Tokens are generated on each run and printed once. Only SHA-256 hashes are stored in D1.

---

## Architecture & Security

- **Token storage:** Merchant tokens (`pmk_live_...`) and Personal Access Tokens (`pmk_usr_...`) are stored as SHA-256 hashes.
- **Webhook replay protection:** Requests include:
  - `X-Paymock-Event`: `invoice.status_changed` or `test.ping`
  - `X-Paymock-Timestamp`: Unix timestamp in seconds
  - `X-Paymock-Signature`: `sha256=<hex HMAC-SHA256 of "${timestamp}.${rawBody}">`
- **SSRF defense:** Outbound webhook URLs and redirect targets are validated with `isSafeWebhookUrl`, blocking localhost, loopback, link-local, internal domains, IPv6 equivalents, and private RFC1918 ranges in production.
- **Security headers:** Middleware sets strict nonce-based `Content-Security-Policy`, `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, and `Referrer-Policy: strict-origin-when-cross-origin`.
- **Rate limiting & audit log:** Admin mutations are guarded by auth, CSRF checks, rate limiting, and `audit_log` entries.

---

## API & Webhooks

### Merchant API Endpoints

All merchant endpoints authenticate via `X-Token: pmk_live_...`:

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/merchant/details` | Verify token and fetch merchant details |
| `POST` | `/api/merchant/invoice/create` | Create invoice and get `pageUrl` |
| `GET` | `/api/merchant/invoice/status?invoiceId={id}` | Get current invoice status and refund history |
| `POST` | `/api/merchant/invoice/cancel` | Full or partial refund (`amount` in minor units) |
| `POST` | `/api/merchant/invoice/remove` | Expire an unpaid invoice |

### Admin Webhook Test

| Method | Endpoint | Description |
| --- | --- | --- |
| `POST` | `/api/admin/webhooks/test` | Authenticated endpoint sending a signed `test.ping` event to `default_webhook_url` or a validated override URL |
| `POST` | `/api/admin/webhooks/retry` | Retry webhook delivery for an existing invoice |

### Create Invoice Example

```bash
curl -X POST https://paymock.ihorpelykh.com/api/merchant/invoice/create \
  -H "Content-Type: application/json" \
  -H "X-Token: $PAYMOCK_TOKEN" \
  -d '{
    "amount": 4200,
    "ccy": 980,
    "webHookUrl": "https://your-app.example/api/paymock-webhook",
    "merchantPaymInfo": {
      "reference": "order_1001",
      "destination": "Order #1001"
    }
  }'
```

### Partial Refund Example

```bash
curl -X POST https://paymock.ihorpelykh.com/api/merchant/invoice/cancel \
  -H "Content-Type: application/json" \
  -H "X-Token: $PAYMOCK_TOKEN" \
  -d '{
    "invoiceId": "inv_123",
    "amount": 1500,
    "extRef": "refund_part_1"
  }'
```

- When `amount < remainingAmount`, the invoice stays `status: "success"` and `finalAmount` becomes `invoice.amount - refundedTotal`.
- When the cumulative refunded amount equals `invoice.amount`, the invoice transitions to `status: "reversed"` with `finalAmount: 0`.

### Verify Webhook Signature (Node.js / Web Crypto)

```ts
import crypto from 'node:crypto';

export function verifyPaymockWebhook(
  rawBody: string,
  timestamp: string,
  signatureHeader: string,
  webhookSecret: string,
  maxAgeSeconds = 300
): boolean {
  const ts = Number(timestamp);
  if (!Number.isFinite(ts) || Math.abs(Date.now() / 1000 - ts) > maxAgeSeconds) {
    return false;
  }

  const expected =
    'sha256=' +
    crypto
      .createHmac('sha256', webhookSecret)
      .update(`${timestamp}.${rawBody}`)
      .digest('hex');

  const a = Buffer.from(expected);
  const b = Buffer.from(signatureHeader);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
```

---

## Test Card Scenarios

Available as one-click chips on `/pay/:invoiceId`:

| Scenario | Test Card | Behavior |
| --- | --- | --- |
| `Success` | `4441 1144 5555 1234` | Immediately marks invoice `success` |
| `Insufficient Funds` | `4000 0000 0000 9995` | Declines invoice (`failure`) |
| `Expired Card` | `4000 0000 0000 0069` | Marks invoice `expired` |
| `Processing 3s` | `4000 0000 0000 3000` | Sets `processing`, then completes as `success` after 3s |

---

## MCP Server

Run the local stdio MCP server:

```bash
pnpm mcp
```

Or connect via HTTP to `https://paymock.ihorpelykh.com/api/mcp` with a Personal Access Token (`pmk_usr_...`) created in your dashboard profile.

---

## Environment Variables

| Variable | Description |
| --- | --- |
| `NEXT_PUBLIC_APP_URL` | Public origin URL (e.g. `https://paymock.ihorpelykh.com`) |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Clerk publishable key |
| `CLERK_SECRET_KEY` | Clerk secret key (Cloudflare secret / server-only) |
| `CLOUDFLARE_ACCOUNT_ID` | Cloudflare account ID for CI/CD deploys |
| `CLOUDFLARE_DATABASE_ID` | Cloudflare D1 database ID |
| `CLOUDFLARE_API_TOKEN` | Cloudflare API token for Wrangler deploys |
| `MCP_ALLOWED_ORIGINS` | Optional comma-separated allowed origins for `/api/mcp` |
| `LOG_LEVEL` | Logging verbosity (`info`, `debug`, `warn`, `error`) |

---

## Deploy to Cloudflare Workers

1. Create a D1 database:

   ```bash
   wrangler d1 create paymock-db
   ```

2. Configure `wrangler.toml` with your own `database_id` and `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` (or supply them in CI/CD).

3. Apply the database schema:

   ```bash
   wrangler d1 execute paymock-db --remote --file=./schema.sql --yes
   ```

4. Set server secrets:

   ```bash
   wrangler secret put CLERK_SECRET_KEY
   ```

5. Build and deploy:

   ```bash
   pnpm deploy
   ```

GitHub Actions (`.github/workflows/deploy.yml`) supports automated deployments when `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` repository secrets are configured.

---

## Verification

```bash
pnpm run typecheck
pnpm run test:unit
```

---

## License

MIT
