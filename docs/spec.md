# CutePet — MVP specification

> Business source of truth. If the code contradicts this document, ask before changing either.
> It describes the app as it is today. Why things are the way they are is in the decision log at the end.
> Customer-facing text is Spanish; Spanish terms are kept in quotes where they matter.

## 1. Summary and principles

Online store for handmade pet clothing based in La Paz, Bolivia. Customers buy in two ways: paying with a bank QR code and uploading the payment proof, or sending the order through WhatsApp.

- Informal, early-stage business (Bs 200 to Bs 2,000 per month). Payments go to a personal bank account through Bolivia's interoperable QR ("QR Simple"); there is no payment gateway.
- Ready-made items only. Most models have one unit per size; about 10% have several units per size. Stock is tracked per size. Pieces made to measure are agreed by WhatsApp from `/personalizado`.
- Low volume. The owner validates payments by hand.
- **Zero cost:** only the domain is paid. Supabase free plan; the owner hosts the site on her own server.
- **Mobile first:** most customers arrive from WhatsApp on a phone. Every page is designed at 360px first and checked at 360, 768 and 1280px with no horizontal overflow.
- Minimal for the customer; nothing is deleted, everything can be corrected, everything is audited.

## 2. Stack

| Layer         | Choice                                                                            |
| ------------- | --------------------------------------------------------------------------------- |
| Frontend      | Angular 22 (signals, zoneless) + Angular Material 3, pnpm                         |
| Rendering     | Angular SSR (Node/Express) in a Docker image on the owner's VPS (Coolify)         |
| Backend       | Supabase free: Postgres + RLS, Auth (anonymous + Google), Storage, Edge Functions |
| Notifications | Edge Function `notify` → Telegram                                                 |
| CDN and DNS   | Cloudflare                                                                        |

## 3. Roles, sign-in and audit

- **Guest:** a Supabase anonymous user, created only when a QR checkout reserves (after the Turnstile check), never on a plain visit.
- **Customer with account:** order history and "Mis mascotas". Guests see their own orders in `/mi-cuenta` too and keep them by signing in with Google.
- **Admin:** the owner and her helpers, all with the same `admin` role; the audit log shows who did what. The role travels in the JWT (`app_metadata.role`), set by the custom access token hook from `user_roles`.
- **Google OAuth is the only login**, for customers and admins. No email, password or magic link.
- **PKCE flow.** The Supabase client uses `flowType: 'pkce'` and `detectSessionInUrl: false`. Only `/ingresar/google` exchanges the code: it first cleans the address (`?volver=` only), then exchanges, so no code or token stays in the address or the history. A guard on home sends a stray `?code=` or `?error=` there. Return paths are limited to `/mi-cuenta/**` and `/admin/**`. Sign-out is local to the device. With two tabs the newer sign-in wins and the older one says "Este ingreso empezó en otra pestaña…".
- **Keeping guest orders.** A guest on `/mi-cuenta` chooses "Ingresar y guardar estos pedidos" (`linkIdentity`, needs manual linking on) or "Estos pedidos no son míos" (confirm, sign out, plain sign-in). The tap is the consent.
  - New Google account: the guest identity is linked and the orders stay.
  - Existing Google account: Auth refuses the link. For a guest who started linking, the app runs `start_guest_transfer()` and one automatic second sign-in (guarded against loops); then `/mi-cuenta` calls `transfer_guest_orders(token)` and shows a short "Listo". Two pending payments in conflict tie the transfer to the account; a later visit finishes it.
  - When linking is unavailable (manual linking off), the page says so. There is no plain sign-in fallback.
- Anonymous users have the `authenticated` role. RLS and RPCs use the `is_anonymous` claim where a permanent account is needed (my pets, `private.is_permanent_user`).
- **Private functions:** execute on `private` functions is revoked from public; only those that RLS policies need are granted to `authenticated` (`is_admin`, `held_quantity`, `can_upload_payment_proof`, `is_permanent_user`).
- **Audit log:** Postgres triggers record who, when, entity, old value, new value and reason. Cancel, restore, reject proof, revert status and stock adjustment require a reason. Audit rows are never edited or deleted.

## 4. Pages

| Route                      | Page                                                                     | Render |
| -------------------------- | ------------------------------------------------------------------------ | ------ |
| `/`                        | Home: hero, "Busca por" buttons, featured products                       | Server |
| `/catalogo`                | Grid with filters (pet type, category, size)                             | Server |
| `/catalogo/:slug`          | Product: photos, sizes, measurements block, add to cart                  | Server |
| `/carrito`                 | Cart, delivery, measurement check, "Pagar con QR" / "Pedir por WhatsApp" | Client |
| `/pagar`, `/pagar/:code`   | Payment screen: QR, amount, code, countdown, proof upload                | Client |
| `/guia-de-tallas`          | How to measure, suggested size calculator, size table                    | Server |
| `/personalizado`           | Custom request by WhatsApp                                               | Server |
| `/puntos-de-recojo`        | Active pickup points with map and video links                            | Server |
| `/privacidad`              | Privacy policy, linked from the footer on every page                     | Server |
| `/ingresar/google`         | Google sign-in return                                                    | Client |
| `/mi-cuenta`               | Orders, keeping guest orders, my pets                                    | Client |
| `/mi-cuenta/pedido/:token` | Order link, no session needed, `noindex`                                 | Client |
| `/admin/**`                | Admin panel (section 6 and 7)                                            | Client |

- Server pages set the title, description and Open Graph tags (image, name, price) for WhatsApp link previews.
- Header: logo, links (Catálogo, Personalizado, Guía de tallas, Puntos de recojo), account and cart icons. On mobile the links move to a side menu; the cart icon stays visible with a badge of units ("Ver carrito, N prendas"), hidden when empty.
- **Home** lives in `features/catalog` because it reuses the product grid. Hero "Diseños exclusivos para tu mascota", "Hecha en La Paz. Pide por WhatsApp o paga ahora con QR y recibe en paquetería." and "Ver catálogo"; the image is an animated line-art SVG (`public/images/cutepet-hero.svg`): the Illimani draws itself in, then keeps turning into a paw and back, with two La Paz cable cars in front. Under `prefers-reduced-motion` a still version (`public/images/cutepet-hero-static.svg`) shows the Illimani and the cable cars. "Busca por": pet types, then categories (same rule as the catalog filters), linking to `/catalogo?mascota=` or `?categoria=`. "Destacadas": up to 6 products marked "Destacar en el inicio", newest first, sold out hidden, reserved last; with none featured in stock, the 6 newest products in stock. Last, "¿Buscas algo a medida? Escríbenos" to `/personalizado`.
- **`/personalizado`**: "¿Buscas algo a medida?", "Hacemos prendas personalizadas. Escríbenos por WhatsApp con fotos de lo que te gusta y las medidas de tu mascota, y te enviamos una cotización." Main button "Escríbenos por WhatsApp", prefilled "¡Hola CutePet! Quiero una prenda personalizada. Te envío fotos y las medidas de mi mascota." Secondary link "¿Cómo medir a tu mascota?". Without a store number the button is hidden and the page says "Muy pronto podrás pedir tu prenda a medida aquí.". There is no form, table, admin section or alert for custom requests.
- **`/puntos-de-recojo`**: linked from the header and from the cart's pickup block ("Conoce nuestros puntos de recojo"). Each active point with city, name, address, hours and notice, plus optional "Abrir en Google Maps" (`maps_url`) and "Ver cómo llegar" (`video_url`, a TikTok link). Links only, no embedded video.
- **Sold-out product link:** "Esta prenda ya no está disponible" with buttons to the catalog and `/personalizado`, without product details, `noindex`. Inactive or unknown products answer 404.

## 5. Catalog, sizes and measurements

**Data.**

- **Product:** name, slug, description, pet type, category, photos, price (BOB), `is_featured`, active.
- **Variant:** size, stock, and the garment's own `neck_cm`, `chest_cm` and `back_length_cm` (all required, above 0, one decimal at most). A product has at most one variant per size; identical pieces are one variant with stock above 1. The same model in the same size with different measurements is a separate product.
- Pet types, categories and sizes are tables the admin edits; never deleted, only deactivated. Pet types are seeded with dog and cat; categories with Abrigos, Vestidos, Otros.
- **Sizes** are reference ranges in cm: `label` (`000`, `00`, `0`, `1`...), `sort_order` (labels do not sort as text), min and max for neck, chest and back length, `active`. `label` and `sort_order` are unique and each min is at most its max. Seeded in a migration:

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

- Deactivating a category, pet type or size does not change existing products. Everyone can read inactive rows; the store asks for active ones only to build the catalog filters, the size guide and the product form options.

**Catalog status.** The `security_invoker` view `catalog_products` computes `catalog_status` per product (`available`, `reserved`, `sold_out`, declared in display order) and `size_ids`, the sizes that still have stock. `catalog_variants` adds `available_stock`. Products with no variants are left out.

- **Reserved** (stock above 0 but every unit held by an active order) stays in the catalog after the available items, with a slightly faded photo and the badge "Alguien la está comprando". On the product page: "Alguien está comprando esta prenda. Si no completa su compra, volverá a estar disponible en unos minutos." and size selection disabled.
- **Sold out** is hidden from customers (catalog, filters, size options) and visible in the admin. A stock adjustment makes it visible again.

**Catalog filters.** Mascota, Categoría and Talla; one choice each, no sorting, no pagination. Active filters live in Spanish query params (`/catalogo?mascota=gato&categoria=abrigos&talla=2`, the size by its label) so filtered links can be shared. The category filter lists active categories with at least one product in the catalog, reserved included. On mobile: a "Filtros" button opens a bottom sheet and active filters are removable chips. Grid: 2 columns on mobile, 3 on tablet, 4 on desktop.

**Product page.** Photos first on mobile (beside the details from 768px). Then, in order: name, price, pet type · category, description, the reserved notice when it applies, the size selector, the measurements block, and the purchase block. A size selector with the sizes in stock (reserved ones disabled; a size already in the cart shows a count badge). Under it, the measurements block for the selected size (or the first size when every size is reserved):

- Title "Medidas de esta prenda (Talla X)", then Largo, Pecho and Cuello in that order, big, in three columns (`<dl>`, announced politely when the size changes).
- An info notice: "Revisa que estas medidas le queden a tu mascota antes de comprar. No aceptamos cambios ni devoluciones. Si la prenda necesita un ajuste, lo hacemos con un costo adicional."
- Link "¿Cómo medir a tu mascota?" to `/guia-de-tallas`.
- There is no calculator on the product page.

The purchase block is "Agregar al carrito" (or the stepper and "Ver carrito"), the stock line and the WhatsApp link, spaced tighter than the sections above so they read as one group. Below the stock line ("Quedan N", "Última unidad" or "No hay más unidades de esta talla"), a secondary link "¿Tienes dudas sobre la prenda? Escríbenos por WhatsApp" to the store number, prefilled "¡Hola CutePet! Tengo una duda sobre la prenda <product>, talla <size>: <product URL>" with the selected size. The URL is the canonical one built from `SITE_URL` (the same as Open Graph), never `window.location`, so it works in SSR and carries no query params. Hidden without a store number.

**Size guide `/guia-de-tallas`** (server rendered, because sizes are edited in the admin). Meta description "Cómo medir a tu mascota y qué talla te sugerimos según sus medidas."

- "Cómo medir": largo de espalda, pecho, cuello, in that order. Each step has its own illustration (`public/images/espalda.jpeg`, `pecho.jpeg`, `cuello.jpeg`) with a description for screen readers. The text is a first draft.
- "Encuentra su talla sugerida": fields Largo, Pecho, Cuello. Largo is required (it decides the fit in the owner's experience); cuello and pecho are optional. A signed-in customer can fill them from "Mis mascotas".
- Matching: each range is [min, next size's min); the last size uses [min, max + 1). Each measurement is matched on its own and the largest match wins.
- Result "Talla sugerida: X". If the measurements fall in different sizes: "Sus medidas caen en tallas distintas. Te sugerimos la más grande." With fewer than three measurements: "Resultado aproximado. Agrega las tres medidas para mayor precisión."
- When the catalog has products in that size (from `catalog_products.size_ids`): "Cada prenda tiene sus propias medidas. Revísalas en la prenda antes de comprar." and the button "Ver prendas en Talla X" to `/catalogo?talla=X`. When it has none: "Por ahora no tenemos prendas en Talla X." and "Pide una prenda personalizada" to `/personalizado`. If stock cannot be loaded, the catalog button is shown.
- Outside every size: "Sus medidas están fuera de nuestra tabla." with the custom request link.
- The copy never says a garment "le queda": it only suggests a size.
- Then the size table.

**Price format.** "Bs 120", and "Bs 120,50" only when the price has decimals. One helper (`price` pipe, `formatPrice()`) formats every price, link previews included. Centimeters use a non-breaking space ("25 cm").

**Style.** Cards and panels use a thin soft border. Badges use palette tokens. `.cp-cta` (cherry red) is only the main buy button of each screen.

## 6. Purchase flows

**Cart** (browser only, `localStorage` key `cutepet.cart.v1`). Each line keeps variant id, quantity, product name and size label; price, photo, measurements and availability always come fresh from the database. On the server the cart is empty; the browser restores it after hydration.

- On the product page "Agregar al carrito" is the `.cp-cta` for the selected size. A snackbar "Agregado al carrito" offers "Ver carrito". Once the selected size is in the cart, a − / + stepper replaces the button (a trash button at 1 unit, + disabled when no more units are available), with the primary "Ver carrito" beside it, so a wrong size can be removed right there. Below them: "Quedan N", "Última unidad" (also for a unique piece already in the cart) or "No hay más unidades de esta talla".
- When the cart opens (and with "Revisar de nuevo") each line is checked: no longer visible or no stock → removed with "Esta prenda ya fue vendida: <name> (Talla X)"; every unit held by an order → stays faded with the reserved note and is left out of totals and the WhatsApp message (a piece held by the customer's own pending payment reads "Está reservada en tu pago pendiente."); fewer units available → quantity lowered with "Solo queda N".
- Each line shows "Medidas de esta prenda: cuello X cm, pecho Y cm, largo Z cm". Lines with several units show the subtotal and "Bs 55 c/u", and "Puedes agregar N más" when 2 or fewer can still be added, or "No hay más unidades de esta talla".
- Delivery choice ("Recojo en paquetería" by default, or "Envío por encomienda a otro departamento"), kept in memory for the visit only. The total is the items only; one line under the chosen option says what delivery costs (section 8).
- **Measurement check:** a required checkbox "Revisé que las medidas de largo de espalda, pecho y cuello de cada prenda le quedan a mi mascota." and below it "No aceptamos cambios ni devoluciones. Si la prenda necesita un ajuste, lo hacemos con un costo adicional." Both buy buttons stay disabled until it is checked; tapping "Pagar con QR" before scrolls to it, focuses it and highlights it. It lives in the cart page store: it survives opening and closing the QR form, not a new visit.
- With QR available, "Pagar con QR" is the `.cp-cta` and WhatsApp is secondary; below 768px the total and the main button sit in a fixed bottom bar with the check reminder. With QR off the cart shows `qr_disabled_message`. Without a store number WhatsApp is hidden; with neither, "Muy pronto podrás hacer tu pedido aquí".

**QR checkout ("Pagar con QR")**, can be switched off from the panel.

1. Form inside `/carrito`: name and phone (8 digits starting with 6 or 7, not remembered) and, for bus parcel, the destination fields.
2. Turnstile check, then the guest session if there is none, then `reserve_order` creates the order in `pending_payment` and holds the items for N minutes (default 15).
3. Payment screen `/pagar/:code`: exact amount, the code as an optional transfer reference ("glosa") with a copy button, the QR with "Descargar QR" as the `.cp-cta`, the countdown (from the server's `seconds_left`, asked again at 0 and when the tab becomes visible), validation hours, proof upload and "Cancelar pedido". `/pagar` without a code opens the latest pending or expired order.
4. Proof upload (images over 5 MB compressed in the browser; PDFs over 5 MB and other types rejected right after choosing). Choosing a file does not upload it: the customer sees "Revisa que sea tu comprobante." with the image large (a PDF shows its file name), then "Enviar comprobante" uploads it or "Elegir otra imagen" ("Elegir otro archivo" for a PDF) opens the picker again. Sending → `proof_uploaded`, items held with no expiry, owner alerted.
5. Confirmation: the order's pickup point (city, name, address, hours, notice) and fee, or the bus parcel destination, the shipping receipt promise and who pays it. A `needs_attention` order only says "Recibimos tu comprobante 🐾. Una de las prendas ya no estaba disponible, así que te escribiremos por WhatsApp para resolverlo." The ordered pieces leave the cart.
6. Expired reservation: "Tu reserva venció" offers "Ya pagué, subir comprobante" (late proof) and "Volver a intentarlo".

- **Coming back:** with a session, the cart asks `my_checkout_order()` and shows "Tienes un pago pendiente: CODE · Continuar" for an order still on time. Another device or cleared data means asking by WhatsApp or using the order link.
- **Conflicts:** a reserved piece is explained in its own row; the page scrolls to it and announces it politely.

**WhatsApp order ("Pedir por WhatsApp").** A plain `wa.me` link opened by the tap (no await before it, so mobile browsers do not block it). An 8 digit number gets `591`. No order code: the owner records it as a quick sale.

```
¡Hola CutePet! Quiero hacer este pedido desde la web:

• Abrigo Osito Rosa · Talla 1 · cuello 28, pecho 42, largo 32 cm · Bs 120 · <product link>
• 2 x Vestido Floral · Talla 0 · cuello 25, pecho 37, largo 27 cm · Bs 190 · <product link>

Total: Bs 310 (3 prendas)
Entrega: recojo en La Paz · Paquetería Central (gratis)

✔ Revisé las medidas de cada prenda.
¿Me confirmas para hacer el pago?
```

- "2 x" and the line subtotal only when the quantity is above 1.
- Delivery line: "recojo en El Alto · Paquetería Ceja (al recoger pago Bs 3)", "recojo en La Paz · Paquetería Central (recojo gratis)", "envío por encomienda a otro departamento (lo pago al recoger en la terminal)" or "(el envío lo paga CutePet)".
- After the tap: "Te abrimos WhatsApp con tu pedido. Cuando lo envíes, te responderemos para coordinar el pago y la entrega." with "Ya lo envié, vaciar carrito" and "Volver al carrito". The cart is never emptied automatically.

**Quick sale (admin, `/admin/venta-rapida`).** Every WhatsApp sale is recorded as an order with channel `whatsapp`, directly `confirmed` (items, name, phone, delivery). The price always comes from the product. Stock is never lowered by hand to record a sale.

**Stock adjustment (admin).** Only for corrections (damaged item, data entry error), with a required reason; audited. It never goes below the units held by orders.

## 7. Orders

**Statuses.** `pending_payment` → `proof_uploaded` → `confirmed` → `ready_for_pickup` | `shipped` → `delivered`; `cancelled` from any status before delivery. Spanish labels live in one place in the code.

| Status             | UI label (es)      | Stock              |
| ------------------ | ------------------ | ------------------ |
| `pending_payment`  | Pendiente de pago  | Held for N minutes |
| `proof_uploaded`   | Comprobante subido | Held, no expiry    |
| `confirmed`        | Confirmado         | Sold               |
| `ready_for_pickup` | Listo para recoger | Sold               |
| `shipped`          | Enviado            | Sold               |
| `delivered`        | Entregado          | Sold               |
| `cancelled`        | Cancelado          | Released           |

**Stock and holds.**

- `reserved_until` lives on the order, so a size with several units can be held by several orders.
- Available = variant stock minus units held by active orders (`pending_payment` with `reserved_until` in the future, or `proof_uploaded`). Computed on read.
- Stock goes down only when an order becomes `confirmed` (or a quick sale is created). Cancelling a sold order puts it back.
- Every check locks the variant rows (`select ... for update`, ordered by id) in the same transaction that writes the order, so a unique piece is never sold twice. Covered by pgTAP and by `pnpm db:test:concurrency` (two real sessions).
- Expired `pending_payment` orders are cancelled at the start of the order RPCs and by a `pg_cron` job every 5 minutes (reason `reservation_expired`).
- A user has at most one active `pending_payment` order.
- `order_items` keeps snapshots of unit price and product name.

**Rules.**

- **Rejected proof** → `cancelled` with a required reason; items released; the owner contacts the customer.
- **Late proof** (reservation expired, or cancelled with `reservation_expired`): a payment is never lost. If every item is still free, the items are taken again and the order moves to `proof_uploaded`. Otherwise the proof is stored, the order moves to `proof_uploaded` with `needs_attention` and the owner is alerted. Orders cancelled by an admin or the customer refuse it.
- **`needs_attention`** orders hold no stock. `confirm_order` checks again and fails listing the pieces that are not free. The flag clears on confirm or cancel.
- **Restore** a cancelled order → back to the exact status before; all items or nothing, failing with the list of pieces no longer free. Into `pending_payment` it gets a fresh window and fails if the customer has another pending order.
- **Revert** follows a fixed map: `proof_uploaded` → `pending_payment` (fresh window), `confirmed` → `proof_uploaded` (web orders only), `ready_for_pickup` / `shipped` → `confirmed`, `delivered` → `ready_for_pickup` or `shipped`. Quick sales never go below `confirmed`; they are cancelled with a reason.
- **Customers** cancel their own order only while `pending_payment` (reason `cancelled_by_customer`). Admins buying in the store follow the same rule; the panel always sends a reason.

**Order links.** Every order has a random `share_token`. `/mi-cuenta/pedido/:token` works without a session, never expires and shows code, status, pieces, total and the pickup point or "envío por encomienda", read through `order_by_share_token(token)`. No name, phone, city, proof, receipt, reason or actions. Linked from the payment screen, the confirmation, `/mi-cuenta`, "Copiar enlace" in the panel, the confirmed, ready and shipped WhatsApp messages ("Sigue tu pedido: …") and the transfer failure screen.

**Admin orders (`/admin/pedidos`).** Opens on "Por revisar" (`proof_uploaded`, `needs_attention` first); other statuses are a filter, and the search by code, name or phone looks in every status. Each order shows its timeline from the audit log (actor: the admin's Google name or email, "Cliente", or "Sistema"). Confirm and advance ask for confirmation; cancel, reject, revert and restore also ask for the reason. Proofs and shipping receipts are in private buckets, shown through signed links that expire after 5 minutes.

**WhatsApp messages to the customer** (buttons in the order page):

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

- Comprobante rechazado (orders cancelled from `proof_uploaded`):

  ```
  Hola {nombre}, revisamos el comprobante de tu pedido {código} y no pudimos confirmar el pago: {motivo}. ¿Nos ayudas a revisarlo? Si ya hiciste la transferencia, envíanos la captura por aquí y lo vemos juntos.
  ```

## 8. Delivery

| Method                                       | Data requested                                   | Cost                                                                                            |
| -------------------------------------------- | ------------------------------------------------ | ----------------------------------------------------------------------------------------------- |
| Pickup point ("Recojo en paquetería")        | Name, phone, chosen point                        | The point's fee, paid at pickup; free from N items (one threshold for every point)              |
| Bus parcel shipping ("Envío por encomienda") | Destination city, recipient name, ID if required | Paid by the customer at the terminal, unless the shipping promotion applies; never in the total |

- **Pickup points** (`pickup_points`): parcel offices. Name, city, address, hours, notice, fee, order, active, optional `maps_url` and `video_url`. Edited in `/admin/configuracion`, never deleted, only deactivated, audited. "Free from N items" counts units.
- Every order keeps a copy of its point (`pickup_point_id`, `pickup_name`, `pickup_city`, `pickup_address`, `pickup_hours`, `pickup_notice`, `pickup_fee`), so later edits never change past orders. A deactivated point still shows on its orders; new orders cannot choose it (`PICKUP_POINT_UNAVAILABLE`). With no active point only bus parcel shipping is offered.
- Cart lines under the chosen point: "Al recoger pagas Bs 2. Gratis desde 3 prendas." or "¡El recojo corre por nuestra cuenta!". A single active point is shown as text. Under bus parcel: "Lo pagas al recoger en la terminal." with the promotion line, or "¡Tu envío por encomienda lo paga CutePet!" once it applies.
- **Shipping promotion:** when on, an order reaching X items or Bs X total gets the bus parcel paid by CutePet. The order keeps `shipping_paid_by_store`.
- **Shipping receipt:** only for bus parcel orders (enforced in the database). The admin uploads the photo (compressed like product photos) and attaches it by hand in WhatsApp. A replaced receipt stays in storage as evidence; the audit log keeps the previous path. Marking "Enviado" without a receipt is allowed with a warning.

## 9. Settings

`/admin/configuracion`, one `settings` row plus `pickup_points`.

- QR checkout on/off and `qr_disabled_message`.
- QR image (uploaded without lossy compression) and its expiry date, required when QR is on. "Vence en X días" from 7 days before. A daily pg_cron job (00:05 La Paz) turns QR off when it expires (audit reason `qr_expired`), and `reserve_order` refuses an expired QR or a missing image.
- Reservation minutes and validation hours.
- `store_whatsapp`: 8 digits starting with 6 or 7; links add `591`.
- Items for free pickup, pickup points, shipping promotion (off by default).
- `core/settings` reads the public columns once as `StoreSettings` (with `qrCheckoutAvailable`: on, with an image, not expired in La Paz time). The settings form keeps its own full read because it edits the row.

## 10. Notifications

**Channels** (`notification_channels`): short name (2 to 40 characters), type (`telegram` | `email`), destination, subscribed events, active. Never deleted, only deactivated; admin-only RLS; audited. Only Telegram is offered; `email` stays in the enum and is skipped when queuing. A Telegram destination is a chat ID (groups are negative); the person must send `/start` to the bot first.

**Events** are queued by the RPC that causes them, never by a status trigger (restore and revert must not alert):

- `submit_payment_proof` → `proof_uploaded` (on time and late).
- `close_expired_qr` (daily, 00:05 La Paz) → `qr_expiry`: warnings 7, 3 and 1 days before, and "El QR venció y se desactivó el pago con QR".
- `send_test_notification` (admin) → `channel_test` for one channel.

**Outbox** (`notifications`): one row per event and channel with the final message, status (`pending`, `sending`, `sent`, `failed`), attempts and last error.

- Written in the order's transaction; `pg_net` calls `notify` after commit without waiting, so a failure never blocks an order.
- `notify` claims rows atomically, sends them and records the result. Rows are never deleted. Up to 3 attempts; `retry-notifications` (pg_cron, every 5 minutes) calls `notify` while retryable rows exist.
- Messages are rendered in Postgres (templates, HTML escaping, La Paz dates, Bs format), so pgTAP covers them.
- Only admins can read the outbox.

**Configuration.** `TELEGRAM_BOT_TOKEN` is the only secret (Edge Function secret). Vault holds `notify_url` and `site_url` per environment; without `notify_url` rows stay `pending`. `notify` runs with `verify_jwt = false`: it only sends rows already queued.

**Messages to the owner** (Telegram HTML, values escaped, phone as a `wa.me/591…` link, America/La_Paz times):

- Proof uploaded: code, total, name, phone, delivery line ("Recojo en {ciudad} · {punto}" or "Envío por encomienda a {ciudad}"), time, link to `/admin/pedidos/:code`.
- Late proof with `needs_attention`: a ⚠️ header saying a piece is no longer free. Late proof with every piece free: the normal alert plus "Llegó después de que venció la reserva; las prendas seguían libres."
- QR alerts link to `/admin/configuracion` and are silent. Proof alerts are never silent.

**Admin page `/admin/notificaciones`:** channel list with name, chat ID, event badges, "Editar", "Enviar prueba" (through the real outbox path), "Desactivar" / "Activar" (buttons, not a toggle) and "Último envío falló: …". Add and edit in a dialog.

## 11. Account and my pets

- `/mi-cuenta` lists the customer's orders (guests included) and the keeping guest orders choice (section 3). It says "dispositivo", not "celular". "¿Compraste en otro dispositivo? Escríbenos" opens WhatsApp with "¡Hola CutePet! Hice un pedido desde otro dispositivo con este número de teléfono y quiero saber cómo va."
- **My pets:** Google accounts only (restrictive `is_anonymous` policy); admins cannot read them. Name, pet type and back length required, chest and neck optional, at most 10 per customer. Deleting is real and not audited. "Usar medidas de …" fills the calculator in the size guide.
- Deleting a user (Authentication → Users) removes their pets, transfers and role; their orders stay with `customer_id` null, with proofs and audit rows.

## 12. Privacy and data deletion

`/privacidad` (server rendered), linked from the footer on every page. Google's OAuth brand verification needs it on the domain and linked from home.

- The business is named "CutePet", as on the Google consent screen.
- What we collect: name, phone, delivery data, Google name and email on sign-in, pet measurements, payment proofs and shipping receipts. Why, where (Supabase) and who sees it (the owner and helpers). Google sign-in only identifies the customer (openid, email, profile).
- Deletion requests go through a WhatsApp button to the store number (hidden without one), prefilled "¡Hola CutePet! Quiero pedir que borren mis datos.", handled within 7 days ("Lo hacemos en un plazo de 7 días.").

## 13. Policies

No returns or exchanges; adjustments at an extra cost, quoted by WhatsApp. Bus shipping is paid by the customer unless the promotion applies. Pickup fee per point, with the point's own notice (for example an extra charge after 1 week). QR payments are validated within the published hours.

## 14. Security

- RLS on every table; the Angular guards are only a UI convenience. Money and stock rules live in Postgres RPCs.
- Views are `security_invoker`.
- Cloudflare Turnstile protects anonymous sign-in. The site key is the public `TURNSTILE_SITE_KEY`; the secret lives only in the Supabase captcha setting.
- Secrets are Edge Function secrets only, never in Angular or the repo. The browser config (`/runtime-config.js`) never holds a secret.
- Product photos are compressed in the browser (longest side 1600px, JPEG, about 550 KB or less) so link previews stay under WhatsApp's 600 KB limit; re-encoding drops EXIF (phone location).
- Dependencies: `pnpm-workspace.yaml` allows install scripts only for `allowBuilds` and enforces `trustPolicy: no-downgrade`. No exceptions without asking the owner.

## 15. Hosting and environments

- The SSR app is a Docker image on the owner's VPS with Coolify, behind Cloudflare (`docs/deploy.md`). Only `www.<domain>` serves; Cloudflare redirects the bare domain with a 301. SPF `v=spf1 -all` and DMARC `p=reject` protect the domain from spoofing.
- Config comes from environment variables at start (`SITE_URL`, `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `TURNSTILE_SITE_KEY`, `NG_ALLOWED_HOSTS`, `NO_INDEX`), so one image serves QA and production. `NG_ALLOWED_HOSTS` must list the production host.
- **Local:** `supabase start`, `supabase db reset` and pgTAP tests. `supabase/seed.sql` and placeholder photos are local only and never pushed. Local admin: one Google OAuth client (Web, Testing) with the local and remote callback URIs, its ID and secret in `supabase/.env` (gitignored); sign in once at `/admin/ingresar`, insert the `user_roles` row, sign out and in again. `supabase migration up` keeps users; `supabase db reset` deletes them.
- **QA:** a free Supabase project on the launch domain with `NO_INDEX=true` (robots disallow everything, every response `noindex`). Test data only, added from the admin panel. Deleted at launch and replaced by a new production project with the same image.
- **Remote changes** (migrations, secrets, dashboard) are done by the owner, one command at a time, `--dry-run` first.
- The free project pauses after a week without activity. No keep-alive job at launch; a paused project is restored by hand from the dashboard.

## 16. Out of scope and optional steps

- Out of the MVP: payment gateway, invoicing, WhatsApp Business API, custom backend API, reviews, coupons, advanced analytics, seasonal discounts on the website.
- **Optional step 11, keep-alive job:** a free scheduled job that queries Supabase daily, for a long break with no visits (holidays, a pause in live streams).
- **Optional step 12, AI proof check:** a step inside `notify` with an OpenRouter vision model (the owner has credits). Reads amount, date, recipient, transaction number and reference; flags mismatches and reused transaction numbers. It only adds information to the alert; a human always confirms the payment. The key is an Edge Function secret.

## 17. Current status

> Updated on 2026-12-10.

- Steps 1 to 10 are done and the store is live at `https://www.cutepetbolivia.com`: (1) base project, (2) schema, RLS, audit and reservations, (3) catalog, product page and size guide, (4) cart and WhatsApp order, (5) admin panel, (6) QR checkout, (7) Telegram notifications, (8) account, sign-in, order links, my pets and custom requests page, (9) home and pickup points page, (10) domain and launch.
- Production is the Supabase project `jknedkzxodgfqccaromd` (Free plan, São Paulo) with all 32 migrations, up to `20261205004609_require_variant_measurements`. The QA project was deleted on 2026-12-05.
- Remote production setup is complete: the Google provider, the custom access token hook, Turnstile and the Supabase captcha, anonymous sign-ins, manual linking, the `TELEGRAM_BOT_TOKEN` secret, the `notify` function, the Vault values `notify_url` and `site_url`, the URL configuration, the Coolify variables, the admin row and the notification channels.
- Tested on production in iPhone Safari: browsing, the measurements block and stepper, a real guest QR checkout with Turnstile, "Descargar QR", the proof preview and upload with the Telegram alert, the order link, linking a guest to a Google account and admin sign-in. Product photos were uploaded from the owner's iPhone, and the owner approved the launch catalog.
- Built in step 10: the privacy page, the measurement check in the cart and the WhatsApp order, the product page measurements block (Largo, Pecho, Cuello), the suggested size in the size guide with its three illustrations, all three measurements required on every variant, the payment proof preview, the home hero and the link preview image (`public/og-image.png`).
- After launch (2026-12-10): the product page WhatsApp link asks about the garment in general and sends the product link; it moved out of the measurements block to below the stock line.
- After launch (2026-12-10): the product page shows pet type · category and the description right after the price, before the size selector; the button, stock line and WhatsApp link form one tight purchase block.
- Search engines are allowed since 2026-12-05 (`NO_INDEX=false`).
- No keep-alive job runs. The Free plan pauses the project after about a week with no requests; restore it from the dashboard if that happens (optional step 11).
- Google verified the OAuth brand on 2026-12-05, without a logo and without a Terms of Service link. Google's sign-in screen shows the CutePet brand.
- Next: section 19, chosen from what the owner sees with real customers in the first weeks.

## 18. Step 10: launch checklist

Commands and dashboard paths are in `docs/deploy.md`.

All 15 items were done by 2026-12-05, including Google's brand verification (item 15).

1. Delete the QA Supabase project.
2. Create the production project (free plan, region closest to Bolivia, e.g. São Paulo).
3. Push the migrations to it (`supabase link`, then `supabase db push --remote --dry-run`, `supabase db push --remote` and `supabase migration list --remote`). Never with `--include-seed`.
4. Google provider: in Google Cloud, add the redirect URI `https://<new-ref>.supabase.co/auth/v1/callback` to the OAuth client and remove the QA one. Publish the consent screen, which is the correct state for production. (In Testing mode any Google account can still sign in, because the app only asks for openid, email and profile.) Then enable Google in the Supabase dashboard with the client ID and secret.
5. Authentication → Hooks: enable the custom access token hook with `public.custom_access_token_hook`.
6. Turn on anonymous sign-ins together with Turnstile (Authentication → Attack Protection → CAPTCHA). Turn on manual linking (Authentication → Sign In / Providers → **Allow manual linking**), which lets a guest keep their orders in a Google account.
7. Notifications: set `TELEGRAM_BOT_TOKEN` with `supabase secrets set --env-file <file outside the repo>`, deploy with `supabase functions deploy notify --no-verify-jwt`, and in the SQL Editor create the Vault values `notify_url` (`https://<new-ref>.supabase.co/functions/v1/notify`) and `site_url` (`https://www.<domain>`). After item 10 (admin row), add the channels from `/admin/notificaciones` and send a test.
8. Authentication → URL Configuration: Site URL `https://www.<domain>`, Redirect URLs `https://www.<domain>/**` only.
9. Coolify: set the new `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` (and `SITE_URL`, `https://www.<domain>`, and `NG_ALLOWED_HOSTS` if the domain changes), then redeploy. Check that the Cloudflare rule "Bare domain to www" still answers 301, and that the SPF (`v=spf1 -all`) and DMARC (`p=reject`) records are still there. If the domain changes, create them again.
10. The owner signs in with Google once, then add the admin row (`insert into public.user_roles ...`, section 15) and sign out and in again.
11. On an iPhone with Safari, test sign-in, a guest QR checkout and linking a guest to Google before launch.
12. Turn noindex off: `NO_INDEX=false`, redeploy, and check that `/robots.txt` allows everything and responses have no `x-robots-tag`.
13. No keep-alive job at launch (optional step 11). If the production project pauses, restore it from the dashboard.
14. Upload product photos from the owner's phone (gallery and camera) on the deployed site.
15. After launch, with noindex off, the owner requests Google's OAuth brand verification again (the domain is verified in Search Console).

## 19. Later refinements

Small items that do not block the launch.

- Remove the duplicate phone hint in the cart form.
- Test "Descargar QR" on a real Android phone.
- Extract the dialog opening helper (`DIALOG_CONFIG` and `open()`) repeated in four admin pages.
- Replace the deprecated `auth.email.enable_signup` and `auth.sms.enable_signup` in `supabase/config.toml` with `auth.*.enabled`, checking that behaviour does not change.
- Initial bundle budget: the production build is about 1.5 kB over its 620 kB warning (621.51 kB) (`angular.json`). Trim the initial bundle or raise the budget slightly.
- Package photo for pickup orders: let the owner attach the photo of the dropped package, reusing the shipping receipt upload (same column and bucket, the check relaxed to pickup orders, label "Foto del paquete"), shown on the order link. The owner still sends the photo by hand in WhatsApp.
- Desktop Chrome: Back right after signing in shows Google's account chooser again.
- Remove "Revisar de nuevo" from the cart: the cart already checks when it opens and `reserve_order` checks again.
- Audit page: translate the fixed reasons that still show as codes (`reservation_expired`, `cancelled_by_customer`, `guest_orders_transferred`).
- Stock adjustment: suggest the reason "Reposición" when adding stock after a new production run.
- Email notifications with Resend from an `avisos.<dominio>` subdomain. Its DNS records must work with the domain's SPF and DMARC (`docs/deploy.md`).
- A store email on the domain (for example `hola@cutepetbolivia.com`) with Cloudflare Email Routing or Zoho Mail. Adjust the SPF and DMARC records together with the Resend item: today `v=spf1 -all` and `p=reject` block all mail from the domain (`docs/deploy.md`).
- Store the measurement confirmation on QR orders as evidence.
- Make the customer WhatsApp messages editable from the admin panel (today changing them needs a deploy).
- Anonymize name and phone on old orders on request (admin flow); the audit log still keeps them.
- Public `/condiciones` page with the store policies (no returns or exchanges, adjustments at an extra cost, bus shipping paid by the customer, pickup fees, QR validation hours), linked from the footer and set as the Terms of Service link in Google's branding.
- Let the customer replace a proof already sent while the order is still in review (`proof_uploaded`).
- Hero animation, second version: the live hero (section 4) already draws the Illimani in line art, turns it into a paw and back, and has a still version under `prefers-reduced-motion`. Still missing from the original idea: the Illimani turning into a running dog and then a cat instead of a paw, in a vintage cartoon style with original characters. The owner is prototyping it separately.

## 20. Decision log

One line per decision and why.

- Ready-made items only; made to measure goes through WhatsApp → the business sells finished pieces, and custom requests vary too much to model.
- Payments by personal bank QR with manual proof validation → zero cost and no gateway is available for an informal business.
- Google OAuth is the only login → Supabase's default SMTP cannot email customers, and Google needs no password handling.
- Guests are created only when QR checkout reserves → no database user for plain visits; Turnstile guards the sign-in.
- Cart in `localStorage`, prices always read fresh → the cart works without a user and never shows a stale price.
- Stock rules in Postgres RPCs with row locks → a unique piece must never be sold twice, even under real concurrency.
- `reserved_until` on the order, not the variant → several orders can hold units of the same size.
- A late proof is always stored → a customer's payment is never lost; `needs_attention` lets the owner resolve conflicts by WhatsApp.
- Nothing is deleted, everything audited by triggers → mistakes are corrected with restore and revert, and the timeline shows who did what.
- Events queued by the causing RPC into an outbox → restore and revert must not alert, and a notification failure must never block an order.
- Telegram only for now → free and instant; email waits for Resend and a sending subdomain.
- Sold out hidden, reserved kept with a badge → customers only see what they can buy, and a reserved piece may come back in minutes.
- Sizes are a reference table; each variant has its own measurements → some pieces (for broad-chested breeds) differ a lot from their size range.
- All three measurements required on every variant (2026-12-05) → a customer's garment did not fit; every piece must show largo, pecho and cuello.
- No fit calculator or tolerance on the product page; a measurements block instead (2026-12-05) → the customer compares the garment's own numbers with their pet, and the store never promises a fit.
- One calculator, in the size guide, giving only a suggested size and a filtered catalog link → each garment has its own measurements, so the guide sends the customer to compare them.
- Calculator and measurement order is always largo, pecho, cuello → a mismatched order between the calculator and the product page led to a wrong purchase. Largo goes first (2026-12-05) because customers look at it first and it decides the fit.
- Required measurement check in the cart and the WhatsApp message → no returns or exchanges, so the customer confirms before paying.
- Custom requests by WhatsApp only, no form or table → they are infrequent and varied; watch real behaviour before automating.
- Product page WhatsApp link about the garment, with the product URL, below the stock line (2026-12-10) → customers ask about the garment in general, not only sizes, and the link tells the owner which garment it is.
- Product description above the size selector and purchase block (2026-12-10) → customers read it before buying, instead of finding it after the button.
- Proof preview before sending (2026-12-05) → a customer uploaded the wrong image by mistake and could not take it back.
- Order links by random token, no session needed → customers on another device or without an account can follow their order without exposing personal data.
- Every order keeps a copy of its pickup point → later edits to a point never change past orders.
- Pickup fee not in the QR total → it is paid at the parcel office.
- Size guide, catalog, product, home, custom request, pickup points and privacy are server rendered → link previews on WhatsApp and search engines need real content, and the data is edited in the admin.
- Photos compressed in the browser to about 550 KB → WhatsApp ignores preview images above about 600 KB, and EXIF location is dropped.
- One Docker image configured at runtime → the same build serves QA and production on the owner's VPS.
- No keep-alive job at launch → weekday live streams bring daily traffic; a paused project is restored by hand.
- QA project deleted at launch and replaced → free plan limits, and production starts with no test data.
