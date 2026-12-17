# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

AeroTouch is an e-commerce React application for selling performance insoles and related products. It integrates with Shopify for the storefront/checkout and uses a custom SPA routing system.

## Commands

```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview

# Deploy to Shopify theme (requires Shopify CLI)
npm run shopify:dev
```

**Note:** This project uses Vite (not Bun), despite the global preference for Bun in other projects.

## Architecture

### Routing
The app uses a custom client-side router based on a `Page` enum (defined in `types.ts`). The `App.tsx` component maintains `currentPage` state and renders the appropriate page component. This is a single-page app without React Router.

### State Management
- **Global state:** Managed in `App.tsx` (cart, checkout, selected products, navigation state)
- **Page components:** Receive data and callbacks via props from App
- **Local state:** Used within individual components for UI interactions

### Key Files

| File | Purpose |
|------|---------|
| `App.tsx` | Main application shell, routing, cart/checkout logic, Shopify integration |
| `types.ts` | TypeScript interfaces (Product, CartItem, Page enum, etc.) |
| `utils/shopify.ts` | Shopify Storefront API client |
| `utils/analytics.ts` | Google Analytics 4 tracking |
| `utils/pricing.ts` | Cart promo tiers (10%/15%/20% off for 2+/3+/5+ items in cart) |
| `utils/mapper.ts` | Converts Shopify API responses to app types |
| `hooks/useSocialProof.ts` | Provides simulated viewer counts and review data |

### Pages (`pages/`)

- **LandingPage** - Hero, features, testimonials, featured products
- **ProductPage** - Main product detail with size/color selectors, quantity tiers, upsells
- **SecondaryProductPage** - Simplified product page for accessories
- **ShopPage / CategoryPage / BestSellersPage** - Product catalog browsing
- **BundleKitsPage / KitProductPage** - Pre-configured product bundles
- **BlogPage / BlogPostPage** - Content pages
- **SupportPage / WarrantyPage / SizeGuidePage** - Customer service pages
- **TrackOrderPage / OrderStatusPage / ReturnsExchangePage** - Order management
- **CartDrawer** - Slide-out cart overlay (not a full page)

### External Integrations

1. **Shopify** - Product catalog, inventory, checkout via Storefront API
2. **Supabase** - Review data storage (see `utils/supabase/`)
3. **Google Analytics 4** - Traffic and conversion tracking

### Pricing System

Cart promo tiers are defined in `utils/pricing.ts` (`PRICING_TIERS`): 10% off at 2+ items, 15% at 3+, 20% at 5+ (total units in cart), shown in the cart's promo progress bar and applied at checkout by matching Shopify Admin automatic discounts (which must NOT combine with each other). The product page quantity cards show flat per-pair prices ($30 → 2 = $60, 3 = $90, 5 = $150); the tier is a cart bonus.

Bundle kits use fixed prices defined in `pages/BundleKitsPage.tsx`.

### Product Page Logic

The Product page can fetch live data from Shopify on mount (`shopify.product.fetchByHandle`). If the fetch fails, it falls back to locally-defined product data. Size/color options come from Shopify variants or fall back to defaults in the component.

### Development Notes

- Tailwind CSS is loaded via CDN in `index.html` (not a build-time import)
- The app uses ES modules with import maps in the HTML for React and Lucide icons
- Environment variables are loaded via Vite's `loadEnv()` and prefixed with `VITE_` for client access
- The `.env` file contains Shopify, Supabase, and GA credentials

### Track Order API (`api/track-order.js`) and Discount Popup (`api/send-popup-email.js`)

Both endpoints share the Shopify Admin API helper in `server/shopify-admin.shared.js`. Server-only env vars: **`SHOPIFY_STORE_DOMAIN`** plus either **`SHOPIFY_ADMIN_ACCESS_TOKEN`** (static Admin token — needs `read_orders` for tracking, `write_discounts` for the popup, and `read_discounts` for the welcome-series redemption check) or **`SHOPIFY_CLIENT_ID`** + **`SHOPIFY_CLIENT_SECRET`** (Dev Dashboard app — [client credentials grant](https://shopify.dev/docs/apps/build/authentication-authorization/access-tokens/client-credentials-grant), token cached ~24h). The popup also needs **`RESEND_API_KEY`** and optionally **`RESEND_FROM_EMAIL`**. The popup endpoint runs under plain `npm run dev` (via Vite middleware in `vite.config.ts`) and Vercel; `/api/track-order` only runs under `vercel dev`.

On popup submit, the server mints a real single-use 20%-off Shopify code (`WELCOME-XXXXXX`, 30-day expiry) via `discountCodeBasicCreate`, then emails it via Resend.

### Admin Orders App (`/admin/orders`, `api/admin-orders.js`)

Hidden, password-protected page (not linked anywhere, `noindex`) listing Shopify orders and letting you set the shipping progress customers see. Logic: `server/admin-orders.shared.js`; overrides stored in Supabase table `order_shipping_progress` (migration `utils/supabase/migrations/20261218_order_shipping_progress.sql`, helper `server/order-progress.shared.js`). Runs under plain `npm run dev` (Vite middleware) and Vercel.

- Env (server-only): **`ADMIN_PASSWORD`** (sent as `x-admin-password`; if unset the API returns 503), plus the existing Shopify Admin vars (`read_orders`) and `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY`.
- Stages: Processing, Out for Delivery (`shipped`), Arrive to {country} (`out_for_delivery`), Delivered. "Automatic" deletes the row and falls back to Shopify's fulfillment data.
- `/api/track-order` reads the override by order name (e.g. `#1002`) and it wins over Shopify, except for cancelled/refunded orders. If Supabase is unavailable it silently falls back to Shopify.
- Carrier/tracking data is stripped from the `/api/track-order` response and the customer pages (dropshipping origin is intentionally not exposed).

### Welcome-Series Drip (`api/cron/welcome-series.js`)

An 8-email flow on top of the popup signup. Email 1 is sent at signup; Emails 2-8 are sent by a daily Vercel Cron (`0 15 * * *` UTC = 8am Pacific, registered in `vercel.json`):

| # | Email | Day | Tracking column |
|---|-------|-----|-----------------|
| 1 | Welcome + code (one designed template, year-round) | 0 | sent at signup |
| 2 | Reminder | 2 | `reminder_sent_at` |
| 3 | Testimonials | 4 | `testimonials_sent_at` |
| 4 | Educational | 7 | `educational_sent_at` |
| 5 | The Mint Editorial | 10 | `mint_editorial_sent_at` |
| 6 | Founder's Words | 14 | `story_sent_at` |
| 7 | You Forgot Your Code | 21 | `forgot_code_sent_at` |
| 8 | Last Chance | 28 | `expiry_warning_sent_at` |

Email 1 is the designed orange 3-panel layout: its artwork lives in `public/email/welcome/` (served at `https://aerotuch.shop/email/welcome/...`, so it must be deployed before emails go out), with the personal code, CTA and footer as live HTML. The CTA links to `/?discount=<code>`; `App.tsx` stores that code and applies it to the Shopify checkout automatically. Email 2 (Reminder) uses the same approach with its artwork in `public/email/reminder/` (top image, a generated gradient strip behind the live code card, bottom image). Shared pieces (`linkedImage`, `codeCard`, `designedFooter`, `SOCIAL_LINKS`) live in `server/email-designed.shared.js`. Test any email in the series with `node scripts/send-test-welcome.mjs <you> [Name] --email=N`. The runner lives in `server/welcome-series.shared.js`; templates and the step table (`WELCOME_SERIES_STEPS`) in `server/welcome-series-templates.shared.js`. Set the real founder name in `FOUNDER_NAME` / `FOUNDER_TITLE` there. For each candidate the runner queries Shopify Admin (`codeDiscountNodeByCode → asyncUsageCount`) and skips anyone who already redeemed, then sends via Resend and writes the per-step `*_sent_at` column on `popup_discount_claims` so a row never gets the same email twice (idempotent). Steps flagged `skipIfExpired` (7, 8) are skipped once the code has expired. Run migration `20260516_welcome_series_v2.sql` before deploying.

Required additional env vars:
- **`CRON_SECRET`** — random secret. Vercel attaches `Authorization: Bearer ${CRON_SECRET}` to scheduled invocations; the endpoint returns 401 without it.
- **`SITE_BASE_URL`** — e.g. `https://aerotuch.shop`. Used to build absolute unsubscribe URLs in emails.

Compliance: every promotional email (Day 0 popup + the 3 drip steps) includes a footer unsubscribe link plus `List-Unsubscribe` / `List-Unsubscribe-Post: One-Click` headers. The unsubscribe endpoint is `GET/POST /api/unsubscribe?token=<token>` and flips `unsubscribed_at` on the row. Tokens are generated on signup and stored unique in `popup_discount_claims.unsubscribe_token` (see migration `utils/supabase/migrations/20260512_welcome_series.sql`).

Production Resend tip: don't ship the welcome series with the default `onboarding@resend.dev` from-address — verify a domain (e.g. `hello@aerotuch.shop`) in Resend and set `RESEND_FROM_EMAIL` before the first cron run, otherwise deliverability tanks after the first dozen sends.

### Meta Conversions API (`server/meta-capi.shared.js`)

Server-side Meta CAPI helper. Currently called from `send-popup-email.handler.shared.js` to fire a **Lead** event on first-time popup signups (skipped for duplicates). Storefront events (ViewContent / AddToCart / InitiateCheckout / Purchase) on `aerotuch.shop` are sent by Shopify's Meta sales channel app, not from this repo.

Required env vars (server-only — do **not** prefix with `VITE_`):
- **`META_PIXEL_ID`** — dataset ID from Events Manager (currently `1026449477008373`).
- **`META_CAPI_ACCESS_TOKEN`** — generate at Events Manager > dataset > Settings > Conversions API > "Generate access token". Shown once; treat as a secret.
- **`META_CAPI_TEST_EVENT_CODE`** — *temporary*. Set to the value from Events Manager > Test Events to make events show up there during verification. **Remove for production** or events won't go to the live dataset.

PII (email, first name) is SHA-256 hashed before sending per Meta's requirements. Match quality is improved by forwarding `client_ip_address`, `client_user_agent`, and the `_fbp` / `_fbc` cookies — `extractClientContext(req)` does this for both Vercel and the Vite dev middleware. Each event includes a UUID `event_id` and is returned in the API response as `leadEventId` so a future browser-side `fbq('track','Lead', ..., {eventID})` can dedupe against it.

CAPI failures are logged but never break the signup flow — the helper always resolves with `{ ok: false, error }` rather than throwing.
