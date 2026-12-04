# تیپت

کشف هوشمند لباس دست‌دوم، متناسب با سلیقه‌ی تو.

- سند محصول (PRD): [`docs/PRD.md`](docs/PRD.md)
- دیتامدل اولیه: [`docs/DATA_MODEL.md`](docs/DATA_MODEL.md)
- اسکلت اپ وب: [`web/`](web/)

## توسعه محلی

```bash
docker compose up -d postgres
npm --prefix web install
npm --prefix web run prisma:generate
npm --prefix web run prisma:migrate -- --name local_setup
npm --prefix web run typecheck
npm --prefix web test
```

دیتابیس توسعه با PostgreSQL و افزونه pgvector اجرا می‌شود و مقدار `DATABASE_URL` نمونه در `web/.env.example` آمده است. تست persistence در صورت تنظیم `DATABASE_URL` اجرا می‌شود و در محیط بدون دیتابیس skip خواهد شد.

## تنظیمات production

- `DATABASE_URL`: اتصال PostgreSQL با pgvector.
- `SMS_PROVIDER_ENDPOINT` و `SMS_PROVIDER_TOKEN`: endpoint سازگار با ارسال JSON شامل `to` و `message`؛ پاسخ می‌تواند `messageId` داشته باشد.
- `STORAGE_UPLOAD_ENDPOINT` و `STORAGE_UPLOAD_TOKEN`: endpoint سازگار با multipart field به نام `file`؛ پاسخ باید `{ "url": "https://..." }` باشد.
- در production اگر storage تنظیم نشده باشد، آپلود تصویر عمداً رد می‌شود؛ local storage فقط برای development است.
- قبل از اجرا، `npx prisma migrate deploy` را اجرا کنید.

## معماری و امنیت

- معماری و جریان داده: [`ARCHITECTURE.md`](ARCHITECTURE.md).
- درخواست‌های تغییردهندهٔ API فقط از مبدأ همسان پذیرفته می‌شوند؛ sessionها در cookie HTTP-only و SameSite نگهداری می‌شوند.
- ورود موفق OTP، sessionهای قبلی کاربر را باطل و session جدید ایجاد می‌کند.
- CI علاوه بر lint، type-check، تست و build، اسکن secret، CodeQL، Semgrep و SBOM تولید می‌کند.
- وابستگی‌های npm و GitHub Actions با Dependabot به‌صورت هفتگی/ماهانه بررسی می‌شوند.

## ارزیابی AI

رتبه‌بندی فعلی فید rule-based و قابل‌تکرار است. تغییرات رتبه‌بندی باید با fixture ثابت و معیارهای precision@5/10، نرخ نقض بودجه، تطابق دسته/سایز، cold-start و latency ارزیابی شوند. embedding تا زمان تکمیل ارزیابی آفلاین، مسیر rollback و بررسی حریم خصوصی فعال نمی‌شود.

## Secondhand Studio — interactive mock marketplace

Open `/studio` from the home page or `/demo`. The Persian RTL studio uses six fictional garments and three local-style drops. It requires no sign-in or database, never writes to the live marketplace, and resets on page reload.

| International reference | Feature adapted for Tippet |
| --- | --- |
| [Poshmark: Posh Parties](https://blog.poshmark.com/posh-parties-101/) | Neighborhood-themed drops: pick a story to load a starter capsule and a budget. These are presets, not live events. |
| [Depop: Outfits](https://www.depop.com/blog/introducing-outfits/) | Three-piece capsule: swap pieces and see the total and remaining budget update in toman. |
| [Vinted: listing descriptions](https://www.vinted.com/help/4/49-how-to-describe-your-item) | Fit Mirror: compare the flat width of a garment you own with a sample item's measurements. |
| [Vestiaire Collective: quality control](https://faq.vestiairecollective.com/hc/en-us/articles/29575022823313-What-is-quality-control) | Garment Passport: inspect disclosed fabric, wear and repairs. This is mock seller disclosure, not authentication. |
| [eBay: Product Research](https://www.ebay.com/help/selling/selling-tools/product-research?id=4853) | Price Radar: see where an asking price sits among fictional sold comparables; not a market valuation. |

## Rival feature rollout — 2026-11-24

### Rivals reviewed

| Market | Product | Features observed |
| --- | --- | --- |
| International | [Vinted](https://www.vinted.co.uk/help/435) | Saved searches with a "+N new" counter, [bundles from one seller](https://www.vinted.com/help/260) with seller bundle discounts, follower alerts for new listings and price drops |
| International | [Poshmark](https://blog.poshmark.com/2026/03/25/your-complete-guide-to-poshmarks-features-tools) | Bundles, seller bundle-discount settings, private offers to likers, offer expiry |
| International | [Depop](https://thriftwagon.com/how-does-depop-work) | Buyer offers the seller can accept, counter, or decline; bundles |
| Iran | Divar | General classifieds: search filters, in-app messaging, listing management |
| Iran | Komodaa | Fashion resale focus with social commerce and payment-provider releases |
| Iran | Basalam | Seller storefronts and marketplace ordering |

### Five features added

| # | Feature | Rival source | Implementation |
| --- | --- | --- | --- |
| 1 | Saved searches with a "+N new" counter | Vinted | `SavedSearch` model, `/api/saved-searches`, save/remove panel on `/search`; the counter resets when `lastSeenAt` advances |
| 2 | Private price offers with expiry and accept/decline | Poshmark, Depop | `Offer` model, `/api/offers`, offer box on item pages, seller inbox with 48-hour expiry and buyer notifications |
| 3 | Follow a seller and get new-listing alerts | Vinted | `SellerFollow` model, `/api/follow`, follow button on item pages, followers notified on publish, `/notifications` |
| 4 | Bundle pricing from a single seller, with seller discount | Vinted, Poshmark | `calculateBundleTotal`, `POST /api/bundles`, seller discount settings in `/profile`, bundle calculator in `/outfits` |
| 5 | In-app notification centre | Divar, Komodaa | `Notification` model, `/api/notifications`, `/notifications` page with unread state and "mark all read" |

### Deliberate limits

- Offers are private price signals. Payment runs through the secure checkout added on 2026-12-04 (see below); accepting an offer alone does not charge anyone.
- Offers below 50% of list price are rejected instead of silently accepted, and a buyer can have only one open offer per item.
- Bundle totals are quotes, not orders; each item still has to be bought separately through secure checkout.
- Follow alerts fire on publish only; price-drop notifications are modelled but not emitted yet.
- Saved searches compute the new-listing count on read; there is no background scheduler.
- The seller dashboard now reads real listings and offers instead of demo rows.
- All new UI is Persian/RTL, keyboard-operable, and labels unavailable or unverified states explicitly.

Migration: `web/prisma/migrations/20261124000000_add_social_offers_and_alerts`.

Validation: 86 tests pass (one PostgreSQL integration test skipped without a database); typecheck passes; lint passes with the existing font warning. No browser or visual testing was performed.

## Secure checkout, verified reputation, and in-app chat — 2026-12-04

Three gaps identified after the rival review: deals ended in WhatsApp with no record, sellers had no verified history, and chat was a static mock.

| # | Area | What shipped |
| --- | --- | --- |
| 1 | Escrow checkout | `Order` model, `/checkout`, `/orders`, `/orders/[id]`; Zarinpal gateway plus an explicitly labelled mock gateway; buyer pays item price + platform fee, funds sit in `HELD`, release on buyer confirmation or 72-hour auto-release; seller refund while held |
| 2 | Verified reputation | `Review` model tied to released orders only, star + text reviews, seller rating average and completed-sale count on item and seller pages, phone-verified badge set at OTP verification |
| 3 | Chat and shipping | `ChatThread`/`ChatMessage` models, `/chat` thread list and conversation, "message seller" from item and order pages, shipping method + tracking code entered by the seller at dispatch |

### Payment and security rules

- Amounts are read from the database, never from the client; the gateway callback verifies the authority server-side with the merchant ID and the stored buyer total.
- Callbacks are idempotent (`updateMany` guarded on `AWAITING_PAYMENT`) and cannot release funds; only the buyer's confirmation or the auto-release timer can.
- One open order per listing (`AWAITING_PAYMENT`/`HELD`), no self-purchase, fee rate clamped to 0–20%.
- The mock gateway is refused in production unless `PAYMENT_ALLOW_MOCK=1`; the checkout UI says plainly that no real money moves.
- Reviews require a `RELEASED` order and the buyer as author; one review per order (`Review.orderId` unique).
- Chat threads are limited to the buyer and seller of that item; message bodies are capped at 1000 characters.
- Auto-release is settled lazily on read because this deployment has no background worker.

### Configuration

`PAYMENT_GATEWAY` (`mock`|`zarinpal`), `ZARINPAL_MERCHANT_ID`, `ZARINPAL_SANDBOX`, `PUBLIC_BASE_URL`, `PLATFORM_FEE_RATE` (default `0.05`). See `.env.docker.example`.

### Limits

- Refunds are recorded in the app; the actual Zarinpal refund API is not called, so money movement must still be completed in the gateway panel.
- Shipping is a tracking-code handoff, not a carrier integration; there is no label printing or pickup booking.
- No chat attachments, push notifications, or read receipts beyond the unread counter.

Migration: `web/prisma/migrations/20261204000000_add_orders_reviews_and_chat`.

Validation: 108 tests pass (one PostgreSQL integration test skipped without a database); typecheck passes; lint passes with the existing font warning. No browser or visual testing was performed, and the migration has not been run against a live database here.

## Competitive and UX review — 2026-10-26

This is a source/code review, not a live usability benchmark. Iranian reference products are Divar (general classifieds), Komodaa (fashion resale/social commerce), and Basalam (seller marketplace). Public descriptions are incomplete; the opportunities below do **not** imply competitors lack these features.

### Five prioritized feature opportunities

| Priority | Opportunity | Current gap and acceptance criteria |
| --- | --- | --- |
| 1 | Saved searches and new-listing alerts | Search exists but saved-query persistence and notification delivery do not. Persist normalized filters per user, support unsubscribe, and deduplicate alerts. Validate repeat visits and alert-to-listing clicks. |
| 2 | Fit confidence and garment measurements | Size labels already exist; add chest/waist/length in cm, a measurement guide, and explicit missing-data states. Explain fit without guaranteeing it. Validate measurement coverage and buyer contact conversion. |
| 3 | Buyer protection and dispute tracking | Checkout is a preview, not escrow. Integrate an approved payment provider, idempotent verified callbacks, delivery confirmation, dispute/refund states and clear fees before describing payment as protected. Track completed orders and dispute resolution time. |
| 4 | Seller reputation and transaction-linked reviews | Seller age/completeness is not a verified reputation. Add completed-order reviews, report/moderation tools and a transparent verification label; prevent self-reviews and duplicate reviews. Measure fraud reports and repeat purchases. |
| 5 | Shoppable outfits using live inventory | Current outfits use catalog fixtures. Generate only from active listings, constrain total budget and size, explain recommendations, and exclude sold items. Measure outfit saves and contact conversion; keep AI claims separate from rule-based ranking. |

Research: [Komodaa publisher listing](https://play.google.com/store/apps/details?hl=fa&id=com.komodaa.app), [third-party marketplace comparison](https://rankesh.com/marketplace/), [third-party Divar feature guide](https://pishkhanak.com/blog/download-divar-classifieds-app). The publisher listing confirms resale positioning and payment-related release notes; saved-search and marketplace-protection descriptions from third-party sources need official verification before specification. Google Play's wishlist UI is not evidence of an in-app favorites feature.

### Duplication and unnecessary surface area

- No byte-identical tracked files were found. No folders were identified as safe to delete wholesale.
- Import-reference review flags `web/src/components/coming-soon-banner.tsx` and `web/src/components/item-interactions.tsx` as unused legacy alternatives to the current `ui/coming-soon` and `items/item-actions` components. `ui/skeleton.tsx` also has no current imports. Retained pending explicit deletion approval.
- `web/src/lib/search.ts` supports catalog fixtures/tests; `items.ts` searches PostgreSQL. These are distinct demo/live paths, not interchangeable implementations. Likewise the static denim route and catalog remain referenced by previews; do not delete them blindly.
- Phone normalization exists in both `auth.ts` and `utils.ts` with different error/format semantics. Consolidation requires contract tests rather than a rename.
- `/ingestion`, `/outfits`, `/chat`, `/checkout`, and `/revenue` contain previews. Keep preview labels and real alternatives prominent; do not create a second manual listing form alongside `/seller/new`.
- `/metrics` and `/expansion` are live aggregate pages, not customer purchase steps. Their audience and access policy should be decided before adding them to primary navigation.
- README/wiki claims drift from the implementation. Maintain current route contracts in one place; keep product roadmap separate from shipped behavior.

### Changes delivered in this review

- Blank price form fields no longer fail schema validation. Invalid and inverted price ranges get recoverable feedback instead of a page exception.
- Existing size and minimum-price backend filters are now exposed in search, with URL-persisted form values.
- Added a keyboard skip-to-content link and focus target to the shared shell.
- A page with no active navigation key no longer marks outfits as its current page.
- Added regression tests for empty, invalid and inverted search-price inputs.

The five opportunities above remain proposals, not shipped features. Lint could not start because installed dependencies are absent (`next: not found`); typecheck/tests therefore remain unverified. No production build or browser/visual audit was performed. Reduced-motion styles and focus-visible rules already exist and were preserved.

## Docker

```bash
cp .env.docker.example .env
docker compose build
docker compose up -d
curl -f "http://localhost:${WEB_PORT:-3000}/api/health"
```

If port 3000 is already in use, run `WEB_PORT=3001 docker compose up -d`; see [`docs/DOCKER.md`](docs/DOCKER.md#port-already-allocated).

The compose stack runs PostgreSQL (pgvector), a one-shot `prisma migrate deploy` job, and the Next.js standalone server. Full details, production requirements, and limits: [`docs/DOCKER.md`](docs/DOCKER.md).

## وضعیت MVP

- CI وب برای lint، type-check، تست و build فعال است.
- مجوز MIT در ریشه پروژه ثبت شده است.
- تست Vitest برای منطق دامنه آماده است.
- migration پایه Prisma همراه pgvector و docker compose اضافه شده است.
- راهنمای عکاسی فروشنده در صفحه اصلی نمایش داده می‌شود.
