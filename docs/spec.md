# CutePet — MVP specification

> Business source of truth. If the code contradicts this document, ask before changing either.
> Customer-facing text is Spanish; Spanish terms are kept in quotes where they matter.

## Summary

Online store for handmade pet clothing based in La Paz, Bolivia. Customers buy in two ways: paying with a bank QR code and uploading the payment proof, or sending the order through WhatsApp.

- Informal, early-stage business (Bs 200 to Bs 2,000 per month). Payments go to a personal bank account through Bolivia's interoperable QR ("QR Simple"); there is no payment gateway.
- CutePet sells ready-made items only (no made to order). Most models have one unit per size; about 10% have several units per size. The system tracks stock per size. Pieces made to measure are agreed by WhatsApp from `/personalizado` (custom requests).
- Low volume. The owner validates payments manually.
- **Zero cost:** only the domain is paid. Supabase free plan; the owner hosts the site on her own server.
- Principle: minimal for the customer; nothing is deleted, everything can be corrected, everything is audited.

## Stack

| Layer         | Choice                                                                                     |
| ------------- | ------------------------------------------------------------------------------------------ |
| Frontend      | Angular 22 (signals, zoneless) + Angular Material 3, pnpm                                  |
| Rendering     | Angular SSR (Node/Express). Hosting is handled by the owner                                |
| Backend       | Supabase free: Postgres + RLS, Auth (anonymous + Google), Storage, Edge Functions          |
| Notifications | Edge Function `notify` → Telegram and email (multiple recipients)                          |
| AI            | Out of the MVP. Later: OpenRouter vision model inside `notify`                             |
| Keep-alive    | Not part of the launch. Optional step 11: a free scheduled job that queries Supabase daily |

## Roles and audit

- **Guest:** Supabase anonymous user, created only when a QR checkout starts (not on every visit).
- **Customer with account:** order history and "Mis mascotas" (my pets) with saved measurements. Guests see their own orders in `/mi-cuenta` too and can keep them by signing in with Google.
- **Admin:** owner and helpers. The role travels in the JWT (`app_metadata.role`), set by a custom access token hook.
- **Login:** customers are guests by default; an account is optional. **Google OAuth is the only login**, for customers and admins alike. On sign-in, the anonymous identity is linked to the Google account (`linkIdentity`, needs manual linking enabled) so the guest's orders stay with the customer.
- No email/password and no magic link for now: Supabase's default SMTP only sends to project team members, so it cannot email customers.
- **Audit log:** Postgres triggers record who, when, entity, old value, new value and reason. Cancel, restore, reject proof, revert status and stock adjustment require a reason.

## Pages

| Route               | Page                                                     | Render |
| ------------------- | -------------------------------------------------------- | ------ |
| `/`                 | Home: hero photo, categories, featured products          | Server |
| `/catalogo`         | Grid with filters (pet type, category, size)             | Server |
| `/catalogo/:slug`   | Product: photos, size, "¿Cuál es su talla?", add to cart | Server |
| `/carrito`          | Summary + "Pagar con QR" / "Pedir por WhatsApp"          | Client |
| `/pagar`            | QR, amount, order code, countdown, upload proof          | Client |
| `/guia-de-tallas`   | How to measure + size table + size calculator            | Server |
| `/personalizado`    | Made to measure: WhatsApp link with photos and measures  | Server |
| `/puntos-de-recojo` | Active pickup points with map and video links            | Server |
| `/privacidad`       | Privacy policy, linked from the footer on every page     | Server |
| `/mi-cuenta`        | Orders, order status by link, my pets                    | Client |
| `/admin`            | Admin panel                                              | Client |

"Server" pages must set Open Graph tags (image, name, price) for WhatsApp link previews.

## Catalog and stock

- **Product:** name, slug, description, pet type, category, photos, price (BOB), active.
- **Variant:** size, measurements (neck, chest, back length in cm), stock, `reserved_until` (internal; the customer never fills it).
- **Available** = stock not sold and no active reservation. Computed on read; no cleanup job.
- **Sold out** (no stock left) = hidden from customers, still visible in the admin. A stock adjustment (with a reason) makes it visible again.

## Purchase flows

**QR checkout ("Pagar con QR")** — can be switched off from the panel

1. Name and phone are required (8 digits, starts with 6 or 7) + delivery method.
2. Order created as `pending_payment`; atomic reservation for N minutes (configurable, default 15).
3. Payment screen: QR, exact amount, validation hours, and the order code as an optional transfer reference ("glosa"). The owner matches payments by amount, time, payer name and phone.
4. Customer uploads the payment proof (private bucket) → `proof_uploaded`; the items stay locked with no expiry.
5. `notify` alerts every active notification channel. The admin checks the bank app and confirms or rejects.
6. Reservation expires without a proof → automatic cancellation and stock released.

**WhatsApp order ("Pedir por WhatsApp"):** `wa.me` link with the order prefilled (items, sizes, total, delivery). No order code: the order is recorded later by the admin as a quick sale (see "Step 4" in Decisions).

**Quick sale (admin):** every sale made through WhatsApp is recorded as an **order with channel `whatsapp`**, directly in `confirmed` (pick items, name, phone, delivery). Stock is never lowered by hand to record a sale.

**Stock adjustment (admin):** only for corrections (damaged item, data entry error), with a required reason; audited.

**Conflicts:** item already sold → "Esta prenda ya fue vendida" and it is removed from the cart; reserved by someone else → "Alguien está pagando esta prenda, vuelve a intentarlo en unos minutos".

## Order statuses

`pending_payment` → `proof_uploaded` → `confirmed` → `ready_for_pickup` | `shipped` → `delivered`; `cancelled` from any status before delivery.

| Status             | UI label (es)      | Stock                  |
| ------------------ | ------------------ | ---------------------- |
| `pending_payment`  | Pendiente de pago  | Reserved for N minutes |
| `proof_uploaded`   | Comprobante subido | Locked, no expiry      |
| `confirmed`        | Confirmado         | Sold                   |
| `ready_for_pickup` | Listo para recoger | Sold                   |
| `shipped`          | Enviado            | Sold                   |
| `delivered`        | Entregado          | Sold                   |
| `cancelled`        | Cancelado          | Released               |

- **Cancel** releases stock; the order is never deleted.
- **Restore** a cancelled order takes the items again; if any is no longer free, the system warns and never sells it twice.
- **Revert** a step: back to the previous status with a required reason.
- Each order shows its timeline (who, when, why).

## Delivery

| Method                                       | Data requested                                   | Cost                                                                                                         |
| -------------------------------------------- | ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------ |
| Pickup point ("Recojo en paquetería")        | Name, phone, chosen point                        | Fee of the point paid at pickup (Bs 2 La Paz, Bs 3 El Alto); free from 3 items at every point (configurable) |
| Bus parcel shipping ("Envío por encomienda") | Destination city, recipient name, ID if required | Paid by the customer at the bus terminal; not added to the total                                             |

Pickup points are parcel offices: the customer gives name and phone, the owner drops the package and sends a photo by WhatsApp. There can be several points (La Paz, El Alto and more), managed in the panel (step 8, slice 4d).

After purchase: the chosen point's directions, opening hours and notice (for example an extra charge after 1 week). For shipping, the admin attaches the shipping receipt and sends it through WhatsApp.

## Settings (admin panel)

QR checkout on/off and alternative message · QR image + expiry date (warning "vence en X días") · reservation minutes · validation hours · store WhatsApp number · pickup points (name, city, address, hours, notice, fee, order, active) · items for free pickup (one rule for every point) · shipping promotion (off).

## Notifications

- **Channels table** `notification_channels`: type (`telegram` | `email`), destination (chat ID or address), subscribed events, active. Adding a recipient is adding a row from the panel; no code change.
- **Events:** proof uploaded, QR about to expire.
- **Flow:** the RPC that causes the event writes one row per subscribed channel to the `notifications` outbox → `pg_net` calls the Edge Function `notify` after commit → `notify` sends each row (details in "Step 7" below).
- **To the customer:** buttons in the panel that open WhatsApp with prefilled messages (confirmed, ready for pickup, shipping receipt, proof rejected).
- WhatsApp Business API is out of scope (paid).

## AI (later, optional)

- Added as a step inside `notify`, using a vision model through OpenRouter (the owner has credits).
- Reads amount, date, recipient, transaction number and reference from the proof; flags mismatches and reused transaction numbers.
- Only adds information to the alert. **A human always confirms the payment** in the bank app.
- The OpenRouter key is an Edge Function secret.

## Policies

No returns or exchanges; adjustments are possible at an extra cost, quoted by WhatsApp · bus shipping is paid by the customer · pickup fee per point, with extra charge after 1 week · QR payments are validated within the published hours.

## Out of the MVP

Payment gateway, invoicing, WhatsApp Business API, AI payment check (until enabled), custom backend API, reviews, coupons, advanced analytics, seasonal or time-limited discounts on the website (future).

## Build order

1. ~~Base project~~ (done)
2. ~~Supabase schema: migrations, RLS, audit triggers, atomic reservation (RPC)~~ (done)
3. ~~Catalog, product, size guide (with Open Graph)~~ (done)
4. ~~Cart + WhatsApp order~~ (done)
5. ~~Admin panel: products, quick sale, orders, settings, audit log~~ (done)
6. ~~Full QR checkout~~ (done)
7. ~~Notifications: `notify` Edge Function + `notification_channels`~~ (done, Telegram only)
8. ~~Account, my pets, custom request page (WhatsApp only)~~ (done)
9. ~~Home: featured products and categories, pickup points page~~ (done)
10. Domain and launch
11. (Optional) Keep-alive job
12. (Optional) AI proof check with OpenRouter

## Current status

> Updated on 2026-12-04.

- Steps 1 to 9 are done and deployed to QA. Step 7 sends Telegram alerts only; email notifications (Resend, sending from an `avisos.<dominio>` subdomain) come later.
- The QA project has every migration up to `20261204015543_pickup_point_links`. No migrations are pending.
- The remote QA setup is complete: the Turnstile widget, the Supabase captcha, anonymous sign-ins and the `TURNSTILE_SITE_KEY` variable in Coolify; the `TELEGRAM_BOT_TOKEN` secret, the `notify` function and the Vault values `notify_url` and `site_url`; the Google provider and manual linking (`docs/deploy.md`).
- Step 8 was phone tested in Chrome on iPhone and Android: admin sign-in, guest QR checkout and coming back, linking a guest to a new and to an existing Google account, order links, my pets and the pickup points. iPhone Safari is still untested (step 10 checklist).
- Step 9 was phone tested on QA: a QR pickup order at each of the 3 points and a quick sale with pickup, the Google Maps and TikTok buttons on `/puntos-de-recojo` with the header and cart links, featured products on home and the newest products fallback, and the Perro, Gato and category buttons opening the filtered catalog.
- The home hero still shows the placeholder photo until the owner sends a vertical one.
- Step 10 (launch) is next: first the privacy page and the measurement check ("Step 10: build before launch"), then the launch checklist. The keep-alive job is not part of the launch (optional step 11).

## Later refinements

Small items that do not block the next steps.

- Remove the duplicate phone hint in the cart form.
- Test "Descargar QR" on a real Android phone.
- Extract the dialog opening helper (`DIALOG_CONFIG` and `open()`) repeated in four admin pages.
- Replace the deprecated `auth.email.enable_signup` and `auth.sms.enable_signup` in `supabase/config.toml` with `auth.*.enabled`, checking that behaviour does not change.
- Initial bundle budget: the production build is about 1.5 kB over its 620 kB warning (621.54 kB after the measurement check) (`angular.json`). Check what can be trimmed from the initial bundle, or raise the budget slightly.
- Package photo for pickup orders: let the owner attach the photo of the dropped package in the panel, reusing the shipping receipt upload (same column and bucket, the check relaxed to pickup orders, label "Foto del paquete"). It would show on the order link. WhatsApp links cannot attach images, so the owner still sends the photo by hand.
- Desktop Chrome: Back right after signing in shows Google's account chooser again.
- Remove "Revisar de nuevo" from the cart: the cart already checks when it opens and `reserve_order` checks again.
- Audit page: translate the fixed reasons that still show as codes (`reservation_expired`, `cancelled_by_customer`, `guest_orders_transferred`).
- Stock adjustment: suggest the reason "Reposición" when adding stock after a new production run.
- Email notifications with Resend from an `avisos.<dominio>` subdomain. Its DNS records must work with the SPF and DMARC records of the domain (`docs/deploy.md`).
- Store the measurement confirmation on QR orders as evidence.
- Make the customer WhatsApp messages editable from the admin panel (today changing them needs a deploy).
- Anonymize name and phone on old orders on request (admin flow); the audit log still keeps them.
- Animated line-art SVG hero: a three-peak mountain that morphs into a running dog, then a cat, in a vintage cartoon style with original characters, and a still image under `prefers-reduced-motion`. The owner is prototyping it separately; the photo hero stays for now.

## QA environment

- Purpose: try the deployed site on real phones before launch. No real customers, orders or payments.
- Runs on the owner's VPS with Coolify, behind Cloudflare, on the launch domain. The only host is `www.<domain>`; Cloudflare redirects `<domain>` to it with a 301. How to deploy: `docs/deploy.md`.
- Uses its own free Supabase project (the QA project). It is deleted at launch and replaced by a new production project (step 10). The Docker image is the same; only the environment variables change.
- `NO_INDEX=true` the whole time: `robots.txt` disallows everything and every response carries `noindex`.
- Only test data. `supabase/seed.sql` is for the local stack and is never pushed. Products are added from the admin panel.
- Dashboard setup (done by the owner): Site URL and Redirect URLs, Google provider, the custom access token hook, the admin row, and anonymous sign-ins with the Turnstile captcha (step 6).

## Decisions

> Recorded on 2026-10-26 while planning step 2. Where a decision differs from an earlier section, the decision wins.

### Stock and reservations

- `reserved_until` lives on the **order**, not on the variant, so a size with stock above 1 can be held by several orders at the same time.
- Available = variant stock minus the units held by active orders. An order holds stock while it is `pending_payment` with `reserved_until` in the future, or `proof_uploaded`.
- Stock goes down only when an order becomes `confirmed` (or when a quick sale is created). Cancelling a sold order puts the stock back.
- Every availability check locks the variant rows (`select ... for update`, always ordered by id) inside the same transaction that writes the order, so two orders can never take the same unique item.
- Expiry: expired `pending_payment` orders are cancelled lazily at the start of the order RPCs **and** by a `pg_cron` job every 5 minutes, so the admin list is always accurate.
- A user can have at most **one** active `pending_payment` order.

### Order flow

- **Rejected proof** → `cancelled` with a required reason; items released. The owner contacts the customer by WhatsApp. A rejection made by mistake is undone with restore.
- **Late proof** (reservation already expired): a payment is never lost.
  - If every item is still free, take the items again and move to `proof_uploaded`.
  - If any item is gone, still store the proof, move to `proof_uploaded` with a `needs_attention` flag and notify the owner, who resolves it by WhatsApp.
  - An item is never sold twice.
- **Restore** → back to the exact status before the cancellation. All items or nothing: if any item is no longer free, it fails and lists which ones.
- **Revert** into `pending_payment` → a fresh N-minute reservation window.
- **Quick sales** cannot be reverted below `confirmed`. To undo one, the owner cancels it with a reason.
- **Customers** can cancel their own order only while it is `pending_payment`. After the proof is uploaded, only admins can cancel. A customer cancellation uses the fixed reason `cancelled_by_customer`.
- **`needs_attention` orders hold no stock** (their items are already gone). `confirm_order` locks and checks again on them and fails listing the items that are not free. The flag is cleared automatically when the order is confirmed or cancelled.
- A late proof is accepted for an expired `pending_payment` order, or for a `cancelled` one only when the reason was `reservation_expired`. Orders cancelled by an admin or by the customer reject it.
- **Revert** uses a fixed backward map, not the history:
  - `proof_uploaded` → `pending_payment`
  - `confirmed` → `proof_uploaded` (web orders only)
  - `ready_for_pickup` / `shipped` → `confirmed`
  - `delivered` → `ready_for_pickup` or `shipped`, depending on the delivery method
- **Restore into `pending_payment`** gets a fresh reservation window, and fails if the customer already has another pending order.
- `order_items` stores snapshots of the unit price and the product name, so editing a product never changes past orders.
- Double-booking under real concurrency is tested by a script that opens two database sessions at once (`pnpm db:test:concurrency`), in addition to the pgTAP tests.

### Catalog

- Pet types, categories and sizes are tables the admin edits. Pet types are seeded with dog and cat.
- **Sizes** are configurable and use ranges in cm: `label` (text: `000`, `00`, `0`, `1`...), `sort_order` (int, because the labels cannot be sorted as text), `neck_min`/`neck_max`, `chest_min`/`chest_max`, `back_length_min`/`back_length_max`, `active`. Each min is at most its max; `label` and `sort_order` are unique.
- Sizes are seeded in a migration (business data needed in production; edited later from the admin panel):

  | label | neck  | chest | back length |
  | ----- | ----- | ----- | ----------- |
  | 000   | 17–20 | 25–29 | 15–19       |
  | 00    | 21–23 | 30–34 | 20–24       |
  | 0     | 24–26 | 35–39 | 25–29       |
  | 1     | 27–29 | 40–44 | 30–34       |
  | 2     | 30–32 | 45–49 | 35–39       |
  | 3     | 33–35 | 50–54 | 40–44       |
  | 4     | 36–38 | 55–59 | 45–49       |
  | 5     | 39–44 | 60–67 | 50–54       |
  | 6     | 45–49 | 68–75 | 55–59       |
  | 7     | 50–54 | 76–83 | 60–64       |

- The size table is only a **reference**. Each variant has a required `size_id` (for catalog filters) plus its **exact** measurements `neck_cm`, `chest_cm`, `back_length_cm` (numeric, nullable, greater than 0 when present).
- Exact measurements are those of the **pet** the item fits, so they compare directly with the customer's pet.
- Saving is not blocked when an exact measurement falls outside its size range; the admin UI warns instead (later step).

### For later steps

- **Product page:** shows "Talla X · Medidas de esta prenda: cuello, pecho, largo" when exact measurements exist.
- **Size calculator:**
  - Ranges have 1 cm gaps, so each range is treated as [min, next size's min).
  - Each measurement is matched on its own. The calculator recommends the **largest** match and shows a note if the matches differ.
  - Outside every size → suggest a custom request.
  - If the item has exact measurements, compare against those instead of the table (details in "Step 3" below).

### Delivery and pricing

- The pickup fee is **not** in the QR total (paid at pickup). "Free from 3 items" counts the total quantity in the order and is the same for every point. The fee comes from the chosen point, the threshold from settings.
- **Pickup points** (step 8, slice 4d): table `pickup_points`, edited in `/admin/configuracion`, never deleted, only deactivated, audited. Every order keeps a copy of its point (`pickup_point_id`, `pickup_name`, `pickup_city`, `pickup_address`, `pickup_hours`, `pickup_notice`; `pickup_fee` is what it pays), so later edits never change past orders. Confirmation, order link, "Listo para recoger", the Telegram alert and the admin order page read that copy. A deactivated point keeps showing on the orders that use it; new orders cannot choose it, and a pickup order must name its point (`PICKUP_POINT_UNAVAILABLE`). With no active point the store offers only bus parcel shipping.
- **Shipping promotion:** when on, if the order reaches X items **or** Bs X total (both in settings), CutePet pays the bus parcel fee. The order stores a snapshot (`shipping_paid_by_store`) so later setting changes do not alter past orders.

### Security

- Cloudflare Turnstile protects anonymous sign-in (step 6). The site key is the public `TURNSTILE_SITE_KEY` variable; the secret lives only in the Supabase captcha setting.
- Dependency security: `pnpm-workspace.yaml` only allows install scripts for the packages listed in `allowBuilds` and enforces `trustPolicy: no-downgrade`. No exceptions are added without asking the owner.

### Hosting

- Hosting the SSR app is handled by the owner: a Docker image on the owner's VPS with Coolify, behind Cloudflare (`docs/deploy.md`). Only the domain is paid.
- Configuration is read from environment variables when the server starts (`SITE_URL`, `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `TURNSTILE_SITE_KEY`, `NG_ALLOWED_HOSTS`, `NO_INDEX`), so one image serves QA and production. The browser gets them from `/runtime-config.js`, so they must never include a secret.
- Angular SSR answers only the hosts in `NG_ALLOWED_HOSTS`, so that variable must list the production domain (and `www` if used).
- The free Supabase project pauses after a week without activity. Decided on 2026-12-04: no keep-alive job at launch, because weekday live streams bring daily traffic and weekends are only 2 days. A paused project is restored by hand from the dashboard. The job stays as optional step 11, for a long break with no visits (holidays, a pause in live streams).

### Scope and workflow of step 2

- `pets` and `notification_channels` are left for their steps (8 and 7). `custom_requests` was dropped in step 8: custom requests go through WhatsApp. The `settings` table is included now.
- Development uses the local Supabase stack (`supabase start` / `supabase db reset`) with pgTAP tests for RLS and every RPC rule (double-booking, restore conflicts, permissions).
- The remote Supabase project is never touched without asking the owner first.

### Step 3: catalog, product page and size guide

> Recorded on 2026-10-26 while planning step 3, and revised the same day: ready-made items only, no sold gallery, mobile first. Calculator, price format and card style revised on 2026-10-27.

**Ready-made only.** Made to order was removed completely by new migrations: the product availability type and lead days, the `in_production` status, the made-to-order snapshot on `order_items`, and the RPC branches. Postgres cannot drop an enum value, so `order_status` was replaced by a new type (there was no production data).

**Catalog status.** A `security_invoker` view `public.catalog_products` computes, per product, `catalog_status` (`available`, `reserved`, `sold_out`, declared in display order) and the sizes that still have stock. Products with no variants are left out.

- **Reserved** (stock above 0 but every unit held by an active order) stays in the catalog, sorted after the available items.
  - Card: slightly faded photo and a soft badge "Alguien la está comprando".
  - Product page: "Alguien está comprando esta prenda. Si no completa su compra, volverá a estar disponible en unos minutos." Size selection is disabled.
- **Sold out** is hidden from customers: not in the catalog, the filters or the size options. The admin still sees it.
- There is no sold gallery.

**Sold-out product page.** An old link shows a friendly page "Esta prenda ya no está disponible" with buttons to the catalog and `/personalizado`, without the product details, marked `noindex`. Inactive or unknown products answer 404.

**Catalog filters.**

- Mascota, Categoría and Talla. One choice per filter, no sorting, no pagination.
- Active filters live in Spanish query params (`/catalogo?mascota=gato&categoria=abrigos`) so filtered links can be shared on WhatsApp.
- The category filter lists only active categories with at least one product shown in the catalog, reserved ones included (confirmed by the owner on 2026-10-27).
- Categories are seeded in a migration: Abrigos, Vestidos, Otros. The admin adds, renames or deactivates them later; a category used by products is deactivated, never deleted.

**Mobile first.** Most customers arrive from WhatsApp on a phone. Pages are designed at 360px first and checked at 360, 768 and 1280px.

- Header on mobile: logo left, cart icon always visible right, menu button that opens a side navigation with the links. Desktop keeps the inline links.
- Filters on mobile: a "Filtros" button that opens a bottom sheet; active filters are shown as removable chips. Desktop keeps the inline row.
- Product grid: 2 columns on mobile, 3 on tablet, 4 on desktop.
- No horizontal overflow at any width, and `scrollbar-gutter: stable` so the layout does not shift when the scrollbar appears.

**Size guide** is rendered on the server (not prerendered) because the size table is edited from the admin panel.

**Size calculator.**

- Back length is required (from the owner's sales experience, it decides the fit); chest and neck are optional. With fewer than three measurements the result says it is approximate.
- **Size guide (table mode):** each range is [min, next size's min); the last size uses [min, max + 1). Each measurement is matched on its own, the largest match is recommended, and a note appears if the matches differ. Outside every size → suggest a custom request.
- **Product page (exact mode):** exact measurements are those of the pet the item fits, so the pet is compared with them, never with the size table (some items are made for broad-chested breeds and differ a lot from their range). The calculator recommends among that product's variants.
  - A measurement fits when |pet − item| ≤ tolerance.
  - Tolerance: global setting `settings.size_tolerance_cm` (default 2 cm) plus an optional per-variant override `variants.tolerance_cm` (nullable, e.g. 4 cm for stretchy fabric). Null uses the global one.
  - "Le queda" when every measurement the customer entered fits; otherwise it says what is different, from the garment's point of view: "La prenda es 3 cm más corta de largo", "La prenda es 2 cm más ancha de pecho".
  - When no size fits within tolerance, it shows the closest one first ("La más cercana: Talla 0", the size whose differences add up to the fewest cm) and then the custom request link.
  - A variant without exact measurements falls back to its size range, as in table mode (confirmed by the owner on 2026-10-27).
- The admin can always save any size and measurements combination; the admin UI only warns, never blocks.

**Product page** shows the sizes that still have stock as a size selector (reserved sizes disabled) and, for the selected size, "Talla X · Medidas de esta prenda: cuello, pecho, largo" when exact measurements exist, listing only the ones present. A size without exact measurements shows its reference ranges instead ("Talla 4 · Medidas de referencia: cuello 36 a 38 cm, pecho 55 a 59 cm, largo 45 a 49 cm"), so the measurements never disappear when the customer switches sizes. "Agregar al carrito" is added in step 4.

**Price format.** "Bs 120" with a space, and no decimals when the price is whole ("Bs 120,50" otherwise). One shared helper formats every price, including link previews.

**Style.** Cards and panels use a thin, soft border (1px, chocolate at low opacity). Badges use palette tokens, never black.

**Content and assets.** Neutral placeholder images and a placeholder `og-image` until the owner provides real ones. The "Cómo medir" text is a first draft to be reviewed; illustrations are a placeholder.

**Local test data.** `supabase/seed.sql` plus placeholder photos uploaded to the local `store-images` bucket. Seed data never reaches production.

**For step 5 (admin panel):** compress product photos on upload. WhatsApp ignores link preview images above about 600 KB, while the bucket accepts up to 5 MB.

### Step 4: cart and WhatsApp order

> Recorded on 2026-10-28 while planning step 4.

**Product page.** "Agregar al carrito" is the only `.cp-cta` on the page and acts on the selected size. After adding, a snackbar "Agregado al carrito" offers "Ver carrito". When the selected size is already in the cart with no more units available, the button becomes a link "Ya está en tu carrito · Ver carrito". When every size is reserved it is disabled. Adding the same size again adds one unit, up to its available stock. A size chip already in the cart shows a small count badge in its corner. Once a size with several units is in the cart, a − / + stepper replaces the button, with a primary "Ver carrito" button beside it (stacked when they do not fit). "Quedan N" or "Última unidad" sits right under them.

**One variant per size.** A product has at most one variant per size (unique product and size in the database). Identical pieces of the same model and size are one variant with stock above 1. If the owner makes the same model in the same size with different measurements, it is created as a separate product.

**Cart storage.** The cart lives in the browser (`localStorage`, key `cutepet.cart.v1`), not in the database: the anonymous user is only created for QR checkout. Each line stores the variant id, quantity, product name and size label. The price is never stored; price, photo, measurements and availability always come fresh from the database. The name and size label are kept only to say which piece was removed when the product is no longer visible. On the server the cart is empty; the browser restores it after hydration.

**Availability check.** When the cart opens (and with "Revisar de nuevo"), every line is checked against the database:

- No longer visible or no stock left → removed from the cart with the notice "Esta prenda ya fue vendida: <name> (Talla X)".
- Stock left but every unit held by an order → stays in the cart, faded, with "Alguien está comprando esta prenda. Si no completa su compra, volverá a estar disponible en unos minutos." It is left out of the totals and the WhatsApp message.
- Fewer units available than in the cart → the quantity is lowered, with "Solo queda N".

A unique piece can only be removed. A size with several units gets a − / + stepper on its line. With more than one unit the line shows its subtotal and the unit price below ("Bs 55 c/u"). "Puedes agregar N más" appears only when 2 or fewer can still be added, and "No hay más unidades de esta talla" at the cap.

**Cart page.** Items, a delivery choice ("Recojo en paquetería" by default, or "Envío por encomienda a otro departamento") and a summary. The total is the items only. Pickup lists the active points as "La Paz · Paquetería Central", with one line under the chosen point: "Al recoger pagas Bs 2. Gratis desde 3 prendas." or, once the cart reaches the threshold (counted in units), "¡El recojo corre por nuestra cuenta!". A single active point is shown as text. The address and hours are not shown in the cart; they appear on the confirmation, the order link and the "Listo para recoger" message. Only while bus parcel shipping is selected, a line under it says "Lo pagas al recoger en la terminal." with the shipping promotion line when there is one (step 6), or only "¡Tu envío por encomienda lo paga CutePet!" once it applies. The QR checkout form repeats the same lines. Only the delivery method is asked here; no name, phone or city.

**WhatsApp order.**

- Shown whenever `settings.store_whatsapp` is set; otherwise the cart says "Muy pronto podrás hacer tu pedido aquí". In step 4 it is the cart's `.cp-cta`. From step 6, QR checkout takes the `.cp-cta` when enabled and WhatsApp stays visible as a secondary button; when QR is off the cart also shows `qr_disabled_message`.
- An 8 digit `store_whatsapp` gets the `591` country code added when building the link (`https://wa.me/<digits>?text=<encodeURIComponent(message)>`). Step 5 validates the number in the settings form.
- The link is a plain link opened by the tap (no await before opening, so mobile browsers do not block it). Availability is checked when the cart opens; the owner still confirms in the chat and the quick sale RPC never sells an item twice.
- Message, with no order code (the owner records it later as a quick sale with its own code):

  ```
  ¡Hola CutePet! Quiero hacer este pedido desde la web:

  • Abrigo Osito Rosa · Talla 1 · cuello 28, pecho 42, largo 32 cm · Bs 120 · <product link>
  • 2 x Vestido Floral · Talla 0 · Bs 190 · <product link>

  Total: Bs 310 (3 prendas)
  Entrega: recojo en La Paz · Paquetería Central (gratis)

  ¿Me confirmas para hacer el pago?
  ```

  - Each line identifies the exact piece: name, size, exact measurements (only those present; omitted when the variant has none), price and product link. "2 x" and the line subtotal only when the quantity is above 1.
  - Delivery line: "recojo en El Alto · Paquetería Ceja (al recoger pago Bs 3)", "recojo en La Paz · Paquetería Central (recojo gratis)", "envío por encomienda a otro departamento (lo pago al recoger en la terminal)" or "(el envío lo paga CutePet)".

- After the tap the cart shows "Te abrimos WhatsApp con tu pedido. Cuando lo envíes, te responderemos para coordinar el pago y la entrega." with "Ya lo envié, vaciar carrito" and "Volver al carrito". The cart is never emptied automatically.

**Header.** The cart icon shows a badge with the number of units in the cart, hidden when empty; its label is "Ver carrito, N prendas" (the visible number must appear as its own word in the label, or AXE flags it). It needs no database call.

### Step 5: admin panel

> Recorded on 2026-11-17 while planning step 5.

**Who uses it.** The owner and her helpers, mostly from a phone. Every admin page is designed at 360px first. Helpers have the same `admin` role as the owner; the audit log shows who did what.

**Slices.** Built and committed one at a time, each with `pnpm check` passing: (1) admin login and layout, (2) products, sizes and stock adjustment, (3) product photos, (4) quick sale, (5) settings, (6) orders with timeline, WhatsApp buttons and shipping receipt, (7) audit log, (8) categories, pet types and sizes.

**Routes.** `/admin/ingresar` (Google sign-in, no guard), `/admin/pedidos`, `/admin/pedidos/:code`, `/admin/venta-rapida`, `/admin/prendas`, `/admin/prendas/nueva`, `/admin/prendas/:id`, `/admin/configuracion`, `/admin/historial`. `/admin` opens the orders list. A signed-in user without the admin role sees "Tu cuenta no tiene acceso al panel".

**Products.**

- Archiving is `is_active = false` and can be undone. Orders in progress continue; new sales of an archived product are refused.
- The slug is generated from the name when the product is created and then locked. "Cambiar enlace" changes it with a warning that shared links stop working.
- A product is created first (data only); sizes and photos are added on its edit page. A product with no variants is not shown in the catalog.
- A variant's `size_id` can be changed only while the variant has no orders (enforced in the database). Otherwise its stock goes to 0 with a reason and a new variant is created. Variants are never deleted.
- Exact measurements outside the size range [min, max] of the table show a warning, never a block.
- Removing a photo deletes both the row and the file in storage.
- Photos are compressed in the browser before upload (no dependency): longest side 1600px, JPEG, quality lowered until the file is about 550 KB or less, so link previews stay under WhatsApp's 600 KB limit. Re-encoding also drops EXIF data (phone location).
- `is_featured` is edited in the admin product form ("Destacar en el inicio") and drives the home page.

**Quick sale.** Price is never editable; it always comes from the product.

**Settings.**

- `store_whatsapp`: 8 digits starting with 6 or 7. The `wa.me` link adds `591`.
- The QR expiry date is required when QR checkout is on. A warning "vence en X días" appears from 7 days before. In step 6 an expired QR turns QR checkout off automatically.
- The QR image is uploaded without lossy compression so it stays scannable.
- The admin form reads the whole `settings` row for editing; the shared settings reader of step 6 is still extracted then.

**Orders.**

- Each order shows its timeline (who, when, from which status to which, why) from the audit log. The actor is the admin's Google name or email, "Cliente" for the order's customer and "Sistema" when there is no actor (expiry job).
- A rejected proof is `cancel_order` with a reason; the "comprobante rechazado" message is offered for orders cancelled from `proof_uploaded`.
- Shipping receipt: only for bus parcel orders (enforced in the database). The admin uploads it to the order as a record and attaches the photo by hand in WhatsApp; no link is sent.
- Marking an order "Enviado" without a receipt is allowed, with a warning.
- The order list opens on "Por revisar" (orders in `proof_uploaded`, the `needs_attention` ones first); other statuses are a filter, and a search by code, name or phone looks in every status.
- Payment proofs and shipping receipts live in private buckets and are shown only through signed links that expire after 5 minutes.
- The shipping receipt photo is compressed like product photos. A replaced receipt stays in storage on purpose: it is evidence of what was sent, and nothing is deleted (admins can upload receipts but not delete them). The audit log keeps the previous path.
- Confirm and advance ask for confirmation; cancel, reject, revert and restore also ask for the reason.

**WhatsApp messages to the customer** (draft, reviewed by the owner):

- Confirmado:

  ```
  ¡Hola {nombre}! Recibimos tu pago del pedido {código} por Bs {total}. ¡Gracias por tu compra! 🐾
  [recojo] Te avisamos cuando esté listo para recoger.
  [encomienda] Te enviaremos la guía cuando lo despachemos.
  ```

- Listo para recoger:

  ```
  ¡Hola {nombre}! Tu pedido {código} ya está listo para recoger en {punto} ({ciudad}).
  📍 {dirección}
  🕒 {horario}
  Recojo: {Bs N al recoger | gratis}
  {aviso del punto de recojo}
  ```

- Guía de envío:

  ```
  ¡Hola {nombre}! Tu pedido {código} ya fue enviado por encomienda a {ciudad}. Te mando la foto de la guía.
  [no pagado por la tienda] Recuerda que el envío se paga al recoger en la terminal.
  [pagado por la tienda] El envío ya está pagado por CutePet.
  ```

- Comprobante rechazado:

  ```
  Hola {nombre}, revisamos el comprobante de tu pedido {código} y no pudimos confirmar el pago: {motivo}. ¿Nos ayudas a revisarlo? Si ya hiciste la transferencia, envíanos la captura por aquí y lo vemos juntos.
  ```

**Audit log.** Read only, no export. Filters by entity and date. The timeline and the audit page share one admin-only RPC that returns the actor label, because the admin cannot read `auth.users`.

**Categories, pet types and sizes.** Added, edited, deactivated and activated again from `/admin/categorias-y-tallas`; never deleted.

- Deactivating does not change existing products: they stay on sale with that category, pet type or size. For that, everyone can read inactive rows (public catalog data); the store asks for active ones only where it builds the catalog filters, the size guide and the options of the product form. The product page reads every size, so a product with a deactivated size keeps its reference measurements.
- Before deactivating, the panel warns how many published products use it ("3 prendas usan esta categoría"). It warns, never blocks.
- A new category or pet type gets its slug from the name; the slug does not change when it is renamed, so filtered links keep working.
- Sizes: `label` and `sort_order` are unique and each min is at most its max. Editing a range changes the size guide and the calculator, and the dialog says so.

**Anonymous users.** Anonymous sign-ins are off on the remote project until step 6, which turns them on together with Turnstile and checks that RLS and RPCs exclude anonymous users (`is_anonymous` claim) where needed.

**Local admin user.**

1. One Google OAuth client (Web, Testing mode) with the redirect URIs `http://127.0.0.1:54321/auth/v1/callback` (local) and `https://<ref>.supabase.co/auth/v1/callback` (remote). Its ID and secret go in `supabase/.env` (gitignored) as `SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID` and `SUPABASE_AUTH_EXTERNAL_GOOGLE_SECRET`.
2. Restart the local stack, open `/admin/ingresar` and sign in with Google once.
3. Give that user the admin role in the local database:

   ```sql
   insert into public.user_roles (user_id, role)
   select id, 'admin' from auth.users where email = '<your email>';
   ```

4. Sign out and in again so the token carries the role.

Apply new migrations with `supabase migration up`, which keeps `auth.users` and the admin row. Use `supabase db reset` only for a clean start; it deletes the users, so steps 2 to 4 must be repeated.

**Remote project.** Migrations are pushed only when step 5 is done and `pnpm check` passes, after asking the owner. The owner configures the Google provider in the dashboard.

### Step 6: QR checkout

> Recorded on 2026-11-20.

- **One settings reader:** `core/settings` reads the public columns once and maps them to `StoreSettings`, including `qrCheckoutAvailable` (on, with an image, and not past its expiry date in La Paz time). The cart, the catalog tolerance, quick sale, the admin order page and checkout all use it. The settings form keeps its own full read because it edits the row.
- **Shared customer rules:** `core/orders/customer-details` has the delivery type and labels, the phone pattern and the Signal Forms schema used by quick sale and QR checkout.
- **Expired QR:** a daily pg_cron job (00:05 La Paz) turns QR checkout off with the audit reason `qr_expired`, and `reserve_order` also refuses an expired QR or a missing image.
- **Cart:** with QR available, "Pagar con QR" is the `.cp-cta` and WhatsApp is secondary. Below 768px the total and the main button sit in a fixed bottom bar. The delivery choice is kept in memory for the visit, never stored. What delivery costs is said in the one line under the chosen option; the total never includes it.
- **Shipping promotion:** shown only when it is on. The cart, the form, the confirmation and the WhatsApp message say when CutePet pays the bus parcel.
- **Form inside `/carrito`:** name, phone and the bus parcel fields. Name and phone are not remembered. The guest session is created only when the customer reserves, after the Turnstile check, and only if there is no session yet.
- **Conflicts:** a reserved piece is explained in its own row; the page scrolls to it and announces it through a polite live region.
- **Payment screen `/pagar/:code`:** exact amount, the code suggested as an optional glosa with a copy button, the QR with "Descargar QR" as the `.cp-cta`, the countdown, validation hours, proof upload and "Cancelar pedido". The countdown starts from the `seconds_left` the server sends and asks the server again at 0 and when the tab becomes visible. `/pagar` without a code opens the latest pending or expired order.
- **Proof files:** images over 5 MB are compressed in the browser; PDFs over 5 MB and other types are rejected with a message.
- **Expired reservation:** "Tu reserva venció" offers "Ya pagué, subir comprobante" (a late proof, always accepted for the latest expired order) and "Volver a intentarlo".
- **Confirmation:** the order's pickup point (city and name, address, hours, notice) and fee, or the bus parcel destination, the promise of the shipping receipt by WhatsApp and who pays it. A `needs_attention` order only says: "Recibimos tu comprobante 🐾. Una de las prendas ya no estaba disponible, así que te escribiremos por WhatsApp para resolverlo." After the proof, the ordered pieces are removed from the cart.
- **Coming back:** when a session already exists, the cart asks `my_checkout_order()` and shows "Tienes un pago pendiente: CODE · Continuar" for an order still on time. Pieces held by that order read "Está reservada en tu pago pendiente." instead of the note about someone else. Another device or cleared browser data means contacting the store by WhatsApp; finding orders by link is step 8.
- **Admins buying in the store** cancel their own order without a reason, like any customer. The admin panel always sends a reason, so it keeps the admin rules.
- **Anonymous users** have the `authenticated` role. Nothing in step 6 needs to block them; pgTAP tests show they reach only their own orders and proofs. `is_anonymous` restrictions belong to step 8.

### Step 7: notifications

> Recorded on 2026-11-22 while planning step 7.

**Where events come from.** Events are queued by the RPC that causes them, not by a status trigger, because restore and revert also reach `proof_uploaded` and must not alert.

- `submit_payment_proof` queues `proof_uploaded` (on time and late proofs).
- The daily `close_expired_qr` job (00:05 La Paz) queues `qr_expiry`: a warning when the enabled QR expires in 7, 3 or 1 days, and "El QR venció y se desactivó el pago con QR" when it turns QR checkout off.
- `send_test_notification` (admin only) queues `channel_test` for one channel, active or not.

**Outbox.** `notifications` holds one row per event and channel: the final message, status (`pending`, `sending`, `sent`, `failed`), attempts and last error.

- Rows are written in the same transaction as the order. `pg_net` calls `notify` only after commit and never waits for it, so a notification failure never blocks or rolls back an order.
- `notify` claims rows atomically, sends them and records the result. The table is the log, the duplicate guard and the retry queue. Rows are never deleted.
- Retries: a failed row is sent again up to 3 attempts in total. A `retry-notifications` pg_cron job every 5 minutes calls `notify` when retryable rows exist. The "Por revisar" order list stays the safety net.
- Messages are rendered in Postgres when queued (templates, HTML escaping, La Paz dates, Bs format), so pgTAP covers them. `notify` only sends.
- The outbox holds personal data: only admins can read it; no access for `anon`, customers or anonymous users.

**Configuration.**

- `TELEGRAM_BOT_TOKEN` is the only secret, as an Edge Function secret.
- Two non-secret values per environment live in Vault: `notify_url` (the function URL) and `site_url` (for links in messages). Without `notify_url` the rows stay `pending` and go out once it is set.
- `notify` runs with `verify_jwt = false`: it only sends rows already queued, so calling it from outside sends nothing new.

**Channels.** `notification_channels`: required short name (2 to 40 characters), type (`telegram` | `email`), destination, subscribed events, active. Never deleted, only deactivated. Admin-only RLS; audited.

- Telegram only in this step. The `email` type stays in the enum, but the panel does not offer it and queuing skips it until the Resend step.
- A Telegram destination is a chat ID (`-?` digits; groups are negative). The person must send `/start` to the bot before their chat ID works.

**Messages to the owner** (Spanish, Telegram HTML). Every customer-provided value (name, city, reason) is HTML-escaped. The phone is a `wa.me/591<number>` link. Dates and times use America/La_Paz.

- Proof uploaded: order code, total, customer name, phone, delivery line ("Recojo en {ciudad} · {punto}" or "Envío por encomienda a {ciudad}"), time, and a link to `/admin/pedidos/:code`. No piece list.
- Late proof with `needs_attention`: a ⚠️ header saying a piece is no longer free and must be resolved by WhatsApp before confirming.
- Late proof with every piece still free: the normal alert plus "Llegó después de que venció la reserva; las prendas seguían libres."
- QR alerts link to `/admin/configuracion`.
- QR alerts are sent silently (Telegram `disable_notification`) because they go out at 00:05. Proof alerts are never silent, at any hour; there is no quiet hours logic.

**Admin page `/admin/notificaciones`.** Mobile first. A list of channels with name, chat ID, event badges, "Editar", "Enviar prueba", "Desactivar" or "Activar" (deactivating asks for confirmation; buttons like "Categorías y tallas" instead of a toggle, so a failed save never leaves the switch showing the wrong state) and "Último envío falló: …" when the latest delivery failed. Add and edit in a dialog. "Enviar prueba" goes through the real path (outbox row → `notify`), and the chat ID field explains the `/start` requirement.

### Step 8: account, sign-in, order links and my pets

> Recorded on 2026-12-03 when step 8 was closed.

**Google sign-in (PKCE).** The Supabase client uses `flowType: 'pkce'` and `detectSessionInUrl: false`. Only `/ingresar/google` exchanges the code: it first cleans the address (`?volver=` only), then exchanges, so no code or token stays in the address or the history. A guard on home sends a stray `?code=` or `?error=` there. Return paths are limited to `/mi-cuenta/**` and `/admin/**`. Sign-out is local to the device. No flow id flag: with two tabs the newer sign-in wins and the older one says "Este ingreso empezó en otra pestaña…".

**Keeping guest orders.** A guest on `/mi-cuenta` sees their orders and chooses "Ingresar y guardar estos pedidos" (`linkIdentity`) or "Estos pedidos no son míos" (confirm, sign out, plain sign-in). The tap is the consent; there is no second confirmation.

- New Google account: the guest identity is linked and the orders stay.
- Existing Google account: Auth refuses the link. Only for a guest who started linking, the app runs `start_guest_transfer()` and one automatic second sign-in (guarded against loops), then `/mi-cuenta` calls `transfer_guest_orders(token)` and shows a short "Listo" notice. Two pending payments in conflict tie the transfer to the account; a later visit finishes it.
- When linking is unavailable (manual linking off), the page says so clearly. There is no plain sign-in fallback.
- QR checkout stays open to guests; no login is required to buy.
- `/mi-cuenta` says "dispositivo", not "celular". "¿Compraste en otro dispositivo? Escríbenos" opens WhatsApp with "¡Hola CutePet! Hice un pedido desde otro dispositivo con este número de teléfono y quiero saber cómo va." The owner finds the order by phone.
- Deleting a user keeps their orders (`customer_id` null), proofs and audit rows. Their pets, transfers and role go with them.

**Order links.** Every order (quick sales too) has a random `share_token`. `/mi-cuenta/pedido/:token` works without a session, never expires, is client rendered and `noindex`. It shows code, status, pieces, total and the pickup point or "envío por encomienda". No name, phone, city, proof, receipt, cancel reason or actions. Read through `order_by_share_token(token)`, which returns only those fields. Linked from the payment screen, the confirmation, `/mi-cuenta`, "Copiar enlace" in the panel, a "Sigue tu pedido: …" line in the confirmed, ready and shipped WhatsApp messages, and the transfer failure screen.

**Private functions.** Execute on `private` functions is revoked from public; only the ones RLS policies need are granted to `authenticated` (`is_admin`, `held_quantity`, `can_upload_payment_proof`, `is_permanent_user`).

**My pets.** Google accounts only (a restrictive `is_anonymous` policy); admins cannot read them. Name, pet type and back length are required, chest and neck optional, at most 10 per customer. Deleting is real and not audited. "Usar medidas de …" fills the size calculator in the size guide and on the product page (`core/pets`).

**Multi-unit stock and pickup points.** Sizes with several units, the cart stepper and the pickup points are described in "Step 3", "Step 4" and "Delivery and pricing".

### Step 8: custom requests

> Decided on 2026-12-03.

Custom requests vary too much (quantities, several sizes, different sizes per item) and are infrequent. For now they go only through WhatsApp; we watch real customer behaviour before automating anything. There is no form, no database table, no admin section and no Telegram alert for custom requests.

**Page `/personalizado`** (Server rendered, because the store WhatsApp number comes from `settings` and one image serves QA and production). Linked from the header, the size calculator ("Pide una prenda personalizada" when no size fits) and the sold-out product page.

- Title "¿Buscas algo a medida?" and the text "Hacemos prendas personalizadas. Escríbenos por WhatsApp con fotos de lo que te gusta y las medidas de tu mascota, y te enviamos una cotización."
- Main button "Escríbenos por WhatsApp" to the store number, prefilled with "¡Hola CutePet! Quiero una prenda personalizada. Te envío fotos y las medidas de mi mascota."
- Secondary link "¿Cómo medir a tu mascota?" to `/guia-de-tallas`.
- Without a store WhatsApp number the button is hidden and the page says "Muy pronto podrás pedir tu prenda a medida aquí.", as the cart does.

My pets stay as they are: they only fill the size calculator.

### Step 9: home and pickup points page

> Decided on 2026-12-03. Built and deployed to QA on 2026-12-04.

- **Home:** it lives in the catalog feature (`features/catalog/pages/home-page.ts`) because it reuses the product grid. Hero with title "Ropa hecha a mano para tu mascota", subtitle "Hecha en La Paz. Pide por WhatsApp o paga con QR." and "Ver catálogo"; the photo is a placeholder (`public/images/home-hero.svg`) until the owner sends a vertical one. "Busca por": buttons for pet types, then categories, with the same rule as the catalog filters, linking to `/catalogo?mascota=` or `?categoria=`. "Destacadas": up to 6 products marked "Destacar en el inicio" in the admin product form (`is_featured`), newest first, sold out ones hidden, reserved ones last with the soft badge. With none featured in stock, the 6 newest products in stock are shown instead. Last, the line "¿Buscas algo a medida? Escríbenos" to `/personalizado`.
- **Pickup points page `/puntos-de-recojo`:** public, linked from the header ("Puntos de recojo", side menu on mobile) and from the cart's pickup block ("Conoce nuestros puntos de recojo"). Lists each active point with city, name, address, hours and notice, an "Abrir en Google Maps" button and a "Ver cómo llegar" button to a TikTok video. Both links are optional per point (`maps_url`, `video_url` on `pickup_points`, empty or one `https://` link), edited in the pickup point form. Links only, no embedded video. A point without links shows no buttons.
- **Pickup follow up migration** (`20261204015324_pickup_points_cleanup`): The old pickup columns of settings are gone, and a pickup order without a point is rejected with `PICKUP_POINT_UNAVAILABLE`.

### Step 10: build before launch

> Decided on 2026-12-04. Built before the launch checklist, each item in its own commit.

**Privacy policy `/privacidad`** (Server rendered). Linked from the footer on every page, home included. Google's OAuth brand verification needs it on our domain and linked from the home page. The owner verified the domain in Google Search Console; the first verification request failed because the privacy URL pointed to `/catalogo`. The owner requests verification again after launch, when noindex is off.

- The Spanish text is drafted for the owner's review before building. Plain and short, accurate to what the app does.
- What we collect: name, phone, delivery data, the Google name and email when signing in, pet measurements in "Mis mascotas", payment proofs and shipping receipts.
- Why we collect it, where it is stored (Supabase) and who can see it (the owner and helpers).
- Google sign-in only identifies the customer (openid, email, profile).
- How long we keep it, and how to ask for deletion (WhatsApp).
- Built on 2026-12-04 (`features/privacy`). The business is named "CutePet", as on the Google consent screen. Deletion requests are handled within 7 days through a WhatsApp button to the store number (hidden without one), prefilled with "¡Hola CutePet! Quiero pedir que borren mis datos." Deleting a user from Authentication → Users was checked on the local stack: pets and the role go with the user (cascade) and orders stay with `customer_id` null.

**Measurement check in the purchase flow.** A customer's garment did not fit and had to be adjusted. No database change.

- Product page: under the size measurements, "Compara estas medidas con las de tu mascota antes de comprar" with a link to the size calculator.
- Cart: each line shows its exact measurements, or the reference ranges when it has none.
- Cart: above the buttons, a required checkbox "Revisé que las medidas de cuello, pecho y largo de espalda de cada prenda le quedan a mi mascota." "Pagar con QR" and "Pedir por WhatsApp" stay disabled until it is checked. It is not remembered between visits. The WhatsApp link stays a plain link opened by the tap.
- Cart: small text below the checkbox, "No aceptamos cambios ni devoluciones. Si la prenda necesita un ajuste, lo hacemos con un costo adicional."
- WhatsApp order message: "✔ Revisé las medidas de cada prenda." before the closing question.
- Built on 2026-12-04. The product page sentence is itself the link, to `#calculadora` (router anchor scrolling is on). Cart lines read "Medidas de esta prenda: …" or "Medidas de referencia: …" from the size of the line (the cart query embeds `sizes`). The checkbox lives in the cart page store, so it survives opening and closing the QR form but not a new visit. The measurement and range text is shared from `core/catalog/measurements-summary.ts`.

### Step 10: launch checklist

Commands and dashboard paths are in `docs/deploy.md`.

1. Delete the QA Supabase project.
2. Create the production project (free plan, region closest to Bolivia, e.g. São Paulo).
3. Push the migrations to it (`supabase link`, then `supabase db push --remote --dry-run`, `supabase db push --remote` and `supabase migration list --remote`). Never with `--include-seed`.
4. Google provider: in Google Cloud, add the redirect URI `https://<new-ref>.supabase.co/auth/v1/callback` to the OAuth client and remove the QA one. Publish the consent screen, which is the correct state for production. (In Testing mode any Google account can still sign in, because the app only asks for openid, email and profile.) Then enable Google in the Supabase dashboard with the client ID and secret.
5. Authentication → Hooks: enable the custom access token hook with `public.custom_access_token_hook`.
6. Turn on anonymous sign-ins together with Turnstile (Authentication → Attack Protection → CAPTCHA), as built in step 6. Turn on manual linking (Authentication → Sign In / Providers → **Allow manual linking**), which lets a guest keep their orders in a Google account.
7. Notifications: set `TELEGRAM_BOT_TOKEN` with `supabase secrets set --env-file <file outside the repo>`, deploy with `supabase functions deploy notify --no-verify-jwt`, and in the SQL Editor create the Vault values `notify_url` (`https://<new-ref>.supabase.co/functions/v1/notify`) and `site_url` (`https://www.<domain>`). After item 10 (admin row), add the channels from `/admin/notificaciones` and send a test.
8. Authentication → URL Configuration: Site URL `https://www.<domain>`, Redirect URLs `https://www.<domain>/**` only.
9. Coolify: set the new `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` (and `SITE_URL`, `https://www.<domain>`, and `NG_ALLOWED_HOSTS` if the domain changes), then redeploy. Check that the Cloudflare rule "Bare domain to www" still answers 301, and that the SPF (`v=spf1 -all`) and DMARC (`p=reject`) records are still there. If the domain changes, create them again.
10. The owner signs in with Google once, then add the admin row (`insert into public.user_roles ...`, see "Local admin user") and sign out and in again.
11. On an iPhone with Safari, test sign-in, a guest QR checkout and linking a guest to Google before launch.
12. Turn noindex off: `NO_INDEX=false`, redeploy, and check that `/robots.txt` allows everything and responses have no `x-robots-tag`.
13. No keep-alive job at launch (optional step 11). If the production project pauses, restore it from the dashboard.
14. Upload product photos from the owner's phone (gallery and camera) on the deployed site.
