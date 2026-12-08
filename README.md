# Anné — Luxury Fragrance Boutique

A full-stack perfume e-commerce site: a customer storefront and a secure admin dashboard sharing one PostgreSQL database.

**Stack:** Next.js 15 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · PostgreSQL (Drizzle ORM) · M-Pesa Daraja · Paystack

---

## Quick start (local)

```bash
npm install
cp .env.example .env.local      # then set ADMIN_PASSWORD (10+ chars, letters and numbers)
npm run db:migrate              # create tables
npm run db:seed                 # sample catalogue, offers, orders and the owner account
npm run dev                     # http://localhost:3000   ·   admin: http://localhost:3000/admin
```

With `DATABASE_URL` empty, the site uses **embedded PostgreSQL (PGlite)** stored in `./.data/pglite`, so nothing needs installing. Only one process can open it at a time: stop `npm run dev` before running `db:seed` or `admin:create`.

Sign in to `/admin` with `ADMIN_EMAIL` / `ADMIN_PASSWORD` from `.env.local`. If `ADMIN_PASSWORD` is empty, the seed generates one and prints it once.

`npm run db:seed -- --reset` wipes the catalogue, offers and orders and seeds fresh sample data (admin accounts are kept).

## Production

1. Create a PostgreSQL database (e.g. Supabase, Neon, RDS) and set `DATABASE_URL`.
2. Set `SITE_URL` to the public https address. This is used in payment callbacks.
3. `npm run db:migrate && npm run db:seed` (the seed only fills an empty database), then `npm run build && npm start`.
4. Set `ALLOW_TEST_PAYMENTS=false`. The test payment method is also always disabled when `NODE_ENV=production`.
5. Schedule `GET /api/cron` every 5 minutes with header `Authorization: Bearer <CRON_SECRET>`. This applies scheduled price changes and expires unpaid orders. The same work also runs lazily on page loads.
6. **Uploads** are written to `UPLOAD_DIR` (default `./.data/uploads`) and served from `/media/…`. On serverless hosts with no persistent disk, mount a volume or replace `src/lib/storage.ts` with S3 / Supabase Storage.

### Payments

| Method | Setup | How it is verified |
|---|---|---|
| **M-Pesa (STK Push)** | `MPESA_CONSUMER_KEY`, `MPESA_CONSUMER_SECRET`, `MPESA_SHORTCODE`, `MPESA_PASSKEY`, `MPESA_CALLBACK_SECRET` (any long random string), `MPESA_ENV=production` when live | The Safaricom callback is checked against the secret in the URL. The result is then confirmed with the **STK Query API** and the amount is checked before the order is marked paid. The order page also polls the backend, which queries Safaricom directly if a callback is missed. |
| **Card (Paystack)** | `PAYSTACK_SECRET_KEY`. In the Paystack dashboard, set the webhook URL to `SITE_URL/api/payments/paystack/webhook` | The webhook HMAC-SHA512 signature is verified, then the transaction is re-verified server-to-server (status, amount, currency). The browser redirect alone is never trusted. |
| **Cash on delivery** | Always on | Staff record the payment in Admin › Orders. |

A payment method only appears at checkout once its keys are configured. Secrets are only read on the server and never reach the browser.

## What's included

**Storefront**
- Home page: hero, three featured collections, bestsellers, special offers, new arrivals, brand story and newsletter.
- Shop: search, category/brand/price/family/collection/on-sale filters, sorting and load-more.
- Product pages: image gallery, sizes, fragrance notes, live stock, quantity selector, related products, and SEO metadata with structured data.
- Cart and checkout: promo codes, delivery fee and free-delivery threshold, M-Pesa / card / cash on delivery.
- Order confirmation page with a private link and a live payment-status check.
- Offers, about, contact and policy pages, plus sitemap and robots files.

**Admin (`/admin`)**
- Overview: total sales, orders, products and customers; a 30-day sales chart; low-stock items; recent orders.
- Products: add, edit, hide, mark as bestseller or new arrival, upload photos, manage sizes, prices, stock, notes and collections. Deleting asks you to type DELETE.
- Pricing: inline price table, bulk updates (± %, ± KES, set price, mark down, remove discount), scheduled price changes, and full price history.
- Offers and promotional codes: percentage or fixed discounts, start and end dates, product selection, featuring on the homepage. Expired offers drop off the store automatically.
- Orders: search and filters, status workflow (processing → dispatched → delivered, or cancel, which returns stock), payment records, timeline and notes.
- Customers: order history and total purchases.
- Website content: hero, collections, offers banner, brand story, about page, contact details, social links, delivery fees and policies.
- Brands and collections.
- Team: roles (Owner, Manager, Catalogue editor, Customer support) and account management.
- Audit log of sign-ins and every important change.

**Security**
- Passwords hashed with bcrypt (cost 12).
- Sessions are random tokens stored as SHA-256 hashes, in httpOnly, SameSite=strict cookies that expire after 8 hours.
- Accounts lock after 5 failed sign-ins, and each IP address is rate-limited.
- Every admin page and action checks the user's role on the server.
- Inputs are validated with Zod. All database access uses parameterised queries.
- Uploads are checked by their file signature (JPG, PNG, WebP or AVIF only, 5 MB maximum).
- Cross-origin POST requests to the API are blocked. Server Actions have their own origin checks.
- Security headers are set on every response.
- Prices are always recalculated on the server. The browser only stores product size IDs and quantities.
- Stock is reserved inside a database transaction, so items cannot be oversold.

## Notes
- **Product photography:** the sample products use genuine product photographs from Unsplash (free licence). Before launch, replace them with official images from your distributors or your own studio shots (Admin › Products › Photographs).
- **Emails:** the site does not send emails yet. Connect a provider (e.g. Resend, Postmark) to send order confirmations and newsletter campaigns. Subscribers are stored in the `newsletter_subscribers` table.
- **Currency:** all prices are whole Kenyan Shillings (KES).
