# ANVI Clothing — Deployment & Payment Integration Handover

## Architecture Summary
- **Frontend**: React 19 + Vite + Tailwind CSS v4 + Motion for React (`src/pages/*`, `src/components/*`).
- **Backend**: Express + TypeScript (`server.ts`, `src/routes/storefront.ts`, `src/routes/admin.ts`).
- **Database**: PostgreSQL via Drizzle ORM (`src/db/schema.ts`, `src/db/drizzle.config.ts`).
- **Authentication & RBAC**: Firebase Authentication (Google Sign-In) with server-side ID token verification (`src/middleware/auth.ts`). Roles: `SUPER_ADMIN`, `ADMIN`, `STAFF`, `INVENTORY_MANAGER`, `ORDER_MANAGER`, `CONTENT_MANAGER`, `CUSTOMER`.

## Pre-Launch Owner Checklist
1. Open `/admin` and sign in with the store owner's Google account (the first user to sign in — or the email configured in `INITIAL_ADMIN_EMAIL` — receives `SUPER_ADMIN`).
2. Replace the starter **Sample** products, prices, fabric details, care instructions, SKUs, and stock quantities under **Admin → Products**.
3. Update **Admin → Content & Sizes** with verified measurements, brand copy, fabric sourcing notes, U & US content, Instagram posts, and finalized Shipping / Returns / Privacy / Terms policies.
4. Configure real domestic and international shipping zones and tax settings under **Admin → Settings & Pay**.
5. Before running marketing campaigns, configure `EMAIL_PROVIDER` and `RESEND_API_KEY` for automated transactional emails.

## Payment Gateway Activation (Deferred Phase)
The platform intentionally ships with `PAYMENT_PROVIDER=none`. All checkout orders are created atomically with:
- Server-calculated subtotal, discounts, shipping, tax, and grand total.
- Atomic stock reservation (`reserved_quantity`) preventing overselling.
- Immutable `order_items`, `customer_snapshot`, and `address_snapshot`.
- `payment_status = NOT_INITIATED` (never falsely marked as paid).

To activate **Razorpay**, **Cashfree**, or **Stripe**:
1. Add the merchant credentials and webhook secret to server environment variables (see `.env.example`).
2. Implement the `PaymentProviderAdapter` interface in `src/services/payment.ts` (`createPaymentIntent`, `verifyPayment`, `handleWebhook`, `refundPayment`, `getPaymentStatus`).
3. Update `getPaymentProvider()` to return the active adapter when `PAYMENT_PROVIDER` matches.
4. Wire the frontend checkout button in `src/pages/CheckoutPage.tsx` to invoke the provider modal/redirect using `paymentIntent.clientPayload`, then rely exclusively on `/api/payments/webhook` (HMAC verified via `verifyWebhookHmac`) to update `payment_status` to `PAID` / `VERIFIED`.
