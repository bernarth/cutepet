-- Step 8, slice 4d: several pickup points (parcel offices), managed from the panel.
-- Points are never deleted, only deactivated. Every order keeps its own copy of the point, so later
-- edits never change what past orders show. "Free from N items" stays one global setting.
-- The old pickup columns of settings stay until the app that reads them is gone. A later migration
-- drops them.

create table public.pickup_points (
  id bigint generated always as identity primary key,
  name text not null check (char_length(trim(name)) between 2 and 60),
  city text not null check (char_length(trim(city)) between 2 and 40),
  address text not null default '' check (char_length(address) <= 300),
  hours text not null default '' check (char_length(hours) <= 200),
  notice text not null default '' check (char_length(notice) <= 300),
  fee numeric(10, 2) not null check (fee between 0 and 100),
  sort_order integer not null default 0 check (sort_order >= 0),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.pickup_points enable row level security;

revoke all on public.pickup_points from anon, authenticated;
grant select on public.pickup_points to anon, authenticated;
grant insert (name, city, address, hours, notice, fee, sort_order, active),
  update (name, city, address, hours, notice, fee, sort_order, active)
  on public.pickup_points to authenticated;

create policy "everyone reads active pickup points" on public.pickup_points
  for select to anon, authenticated
  using (active or (select private.is_admin()));
create policy "admin creates pickup points" on public.pickup_points
  for insert to authenticated
  with check ((select private.is_admin()));
create policy "admin updates pickup points" on public.pickup_points
  for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

create trigger audit_pickup_points after insert or update or delete on public.pickup_points
  for each row execute function private.audit_row();

insert into public.pickup_points (name, city, address, hours, notice, fee)
select 'Punto de recojo La Paz', 'La Paz', s.pickup_address, s.pickup_hours, s.pickup_notice, s.pickup_fee
from public.settings s;

-- The copy of the point on each order. pickup_fee already holds what the order pays
alter table public.orders
  add column pickup_point_id bigint references public.pickup_points (id),
  add column pickup_name text,
  add column pickup_city text,
  add column pickup_address text,
  add column pickup_hours text,
  add column pickup_notice text;

create index orders_pickup_point_id_idx on public.orders (pickup_point_id);

-- Existing pickup orders get the first point, which holds what they show today. The fill is not
-- an owner change, so it writes no audit rows
alter table public.orders disable trigger audit_orders;

update public.orders o
set pickup_point_id = p.id,
    pickup_name = p.name,
    pickup_city = p.city,
    pickup_address = p.address,
    pickup_hours = p.hours,
    pickup_notice = p.notice
from public.pickup_points p
where o.delivery_method = 'pickup_point'
  and p.id = (select min(id) from public.pickup_points);

alter table public.orders enable trigger audit_orders;

alter table public.orders add constraint orders_pickup_point_data check (
  case delivery_method
    when 'pickup_point'
      then num_nulls(pickup_point_id, pickup_name, pickup_city, pickup_address, pickup_hours, pickup_notice) = 0
    else num_nulls(pickup_point_id, pickup_name, pickup_city, pickup_address, pickup_hours, pickup_notice) = 6
  end
);

drop function private.create_order(
  public.order_channel, public.order_status, uuid, jsonb, text, text,
  public.delivery_method, text, text, text
);

-- Without a point the first active one is used, so the app deployed before this migration keeps
-- working until the new one replaces it. The new app always sends the point
create function private.create_order(
  order_channel public.order_channel,
  initial_status public.order_status,
  owner_id uuid,
  items jsonb,
  customer_name text,
  customer_phone text,
  delivery_method public.delivery_method,
  destination_city text,
  recipient_name text,
  recipient_id_number text,
  pickup_point_id bigint
)
returns public.orders
language plpgsql
set search_path = ''
as $$
declare
  store public.settings;
  point public.pickup_points;
  item_count integer;
  total numeric(10, 2);
  is_bus_parcel boolean := delivery_method = 'bus_parcel';
  created public.orders;
begin
  perform private.assert_valid_items(items);
  perform private.lock_and_check_variants(items);

  if exists (
    select 1 from private.parse_items(items) r
    join public.variants v on v.id = r.variant_id
    join public.products p on p.id = v.product_id
    where not p.is_active
  ) then
    perform private.raise_error('VARIANT_NOT_FOUND');
  end if;

  if not is_bus_parcel then
    select pp.* into point
    from public.pickup_points pp
    where pp.active and (create_order.pickup_point_id is null or pp.id = create_order.pickup_point_id)
    order by pp.sort_order, pp.id
    limit 1
    for share;

    if point.id is null then
      perform private.raise_error('PICKUP_POINT_UNAVAILABLE');
    end if;
  end if;

  select * into store from public.settings;

  select sum(r.quantity), sum(r.quantity * p.price)
  into item_count, total
  from private.parse_items(items) r
  join public.variants v on v.id = r.variant_id
  join public.products p on p.id = v.product_id;

  insert into public.orders (
    customer_id, channel, status, customer_name, customer_phone, delivery_method,
    destination_city, recipient_name, recipient_id_number,
    pickup_point_id, pickup_name, pickup_city, pickup_address, pickup_hours, pickup_notice,
    items_total, pickup_fee, shipping_paid_by_store, reserved_until
  ) values (
    owner_id, order_channel, initial_status, trim(customer_name), customer_phone, delivery_method,
    case when is_bus_parcel then nullif(trim(destination_city), '') end,
    case when is_bus_parcel then nullif(trim(recipient_name), '') end,
    case when is_bus_parcel then nullif(trim(recipient_id_number), '') end,
    point.id, point.name, point.city, point.address, point.hours, point.notice,
    total,
    case when not is_bus_parcel and item_count < store.free_pickup_min_items then point.fee else 0 end,
    is_bus_parcel and store.shipping_promo_enabled and (
      coalesce(item_count >= store.shipping_promo_min_items, false)
      or coalesce(total >= store.shipping_promo_min_total, false)
    ),
    case when initial_status = 'pending_payment' then private.reservation_deadline() end
  )
  returning * into created;

  insert into public.order_items (order_id, variant_id, quantity, unit_price, product_name)
  select created.id, r.variant_id, r.quantity, p.price, p.name
  from private.parse_items(items) r
  join public.variants v on v.id = r.variant_id
  join public.products p on p.id = v.product_id;

  return created;
end;
$$;

revoke execute on function private.create_order(
  public.order_channel, public.order_status, uuid, jsonb, text, text,
  public.delivery_method, text, text, text, bigint
) from public, anon, authenticated, service_role;

drop function public.reserve_order(jsonb, text, text, public.delivery_method, text, text, text);

create function public.reserve_order(
  items jsonb,
  customer_name text,
  customer_phone text,
  delivery_method public.delivery_method,
  destination_city text default null,
  recipient_name text default null,
  recipient_id_number text default null,
  pickup_point_id bigint default null
)
returns public.orders
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller uuid := auth.uid();
begin
  if caller is null then
    perform private.raise_error('NOT_AUTHENTICATED');
  end if;

  if not private.is_qr_checkout_open() then
    perform private.raise_error('QR_CHECKOUT_DISABLED');
  end if;

  perform private.expire_stale_orders();

  perform private.cancel_order_row(previous, 'replaced_by_new_order')
  from public.orders previous
  where previous.customer_id = caller and previous.status = 'pending_payment';

  perform private.set_audit_reason(null);

  return private.create_order(
    'web', 'pending_payment', caller, items, customer_name, customer_phone,
    delivery_method, destination_city, recipient_name, recipient_id_number, pickup_point_id
  );
end;
$$;

revoke execute on function public.reserve_order(jsonb, text, text, public.delivery_method, text, text, text, bigint) from public, anon;
grant execute on function public.reserve_order(jsonb, text, text, public.delivery_method, text, text, text, bigint) to authenticated;

drop function public.create_quick_sale(jsonb, text, text, public.delivery_method, text, text, text);

create function public.create_quick_sale(
  items jsonb,
  customer_name text,
  customer_phone text,
  delivery_method public.delivery_method,
  destination_city text default null,
  recipient_name text default null,
  recipient_id_number text default null,
  pickup_point_id bigint default null
)
returns public.orders
language plpgsql
security definer
set search_path = ''
as $$
declare
  created public.orders;
begin
  perform private.require_admin();
  perform private.expire_stale_orders();
  perform private.set_audit_reason(null);

  created := private.create_order(
    'whatsapp', 'confirmed', null, items, customer_name, customer_phone,
    delivery_method, destination_city, recipient_name, recipient_id_number, pickup_point_id
  );

  perform private.shift_order_stock(created.id, -1);
  return created;
end;
$$;

revoke execute on function public.create_quick_sale(jsonb, text, text, public.delivery_method, text, text, text, bigint) from public, anon;
grant execute on function public.create_quick_sale(jsonb, text, text, public.delivery_method, text, text, text, bigint) to authenticated;

-- The order link and the payment screen show the order's own point
drop function public.order_by_share_token(uuid);

create function public.order_by_share_token(token uuid)
returns table (
  code text,
  status public.order_status,
  created_at timestamptz,
  items_total numeric,
  pickup_fee numeric,
  delivery_method public.delivery_method,
  shipping_paid_by_store boolean,
  items jsonb,
  pickup_name text,
  pickup_city text,
  pickup_address text,
  pickup_hours text,
  pickup_notice text
)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if token is null then
    return;
  end if;

  perform private.expire_stale_orders();

  return query
  select
    o.code,
    o.status,
    o.created_at,
    o.items_total,
    o.pickup_fee,
    o.delivery_method,
    o.shipping_paid_by_store,
    (
      select coalesce(
        jsonb_agg(jsonb_build_object('product_name', i.product_name, 'quantity', i.quantity) order by i.id),
        '[]'::jsonb
      )
      from public.order_items i
      where i.order_id = o.id
    ),
    o.pickup_name,
    o.pickup_city,
    o.pickup_address,
    o.pickup_hours,
    o.pickup_notice
  from public.orders o
  where o.share_token = token;
end;
$$;

revoke execute on function public.order_by_share_token(uuid) from public;
grant execute on function public.order_by_share_token(uuid) to anon, authenticated;

drop function public.my_checkout_order(text);

create function public.my_checkout_order(order_code text default null)
returns table (
  id uuid,
  code text,
  status public.order_status,
  cancel_reason text,
  status_before_cancel public.order_status,
  needs_attention boolean,
  delivery_method public.delivery_method,
  destination_city text,
  items_total numeric,
  pickup_fee numeric,
  shipping_paid_by_store boolean,
  customer_phone text,
  seconds_left integer,
  share_token uuid,
  pickup_name text,
  pickup_city text,
  pickup_address text,
  pickup_hours text,
  pickup_notice text
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller uuid := auth.uid();
  target public.orders;
begin
  if caller is null then
    perform private.raise_error('NOT_AUTHENTICATED');
  end if;

  perform private.expire_stale_orders();

  select o.* into target
  from public.orders o
  where o.customer_id = caller
    and o.channel = 'web'
    and (order_code is null or o.code = order_code)
  order by o.created_at desc
  limit 1;

  if target.id is null then
    return;
  end if;

  if order_code is null and not (
    target.status = 'pending_payment'
    or (target.status = 'cancelled' and target.cancel_reason = 'reservation_expired')
  ) then
    return;
  end if;

  return query select
    target.id,
    target.code,
    target.status,
    target.cancel_reason,
    target.status_before_cancel,
    target.needs_attention,
    target.delivery_method,
    target.destination_city,
    target.items_total,
    target.pickup_fee,
    target.shipping_paid_by_store,
    target.customer_phone,
    case
      when target.status = 'pending_payment'
        then greatest(0, ceil(extract(epoch from target.reserved_until - now())))::integer
    end,
    target.share_token,
    target.pickup_name,
    target.pickup_city,
    target.pickup_address,
    target.pickup_hours,
    target.pickup_notice;
end;
$$;

revoke execute on function public.my_checkout_order(text) from public, anon;
grant execute on function public.my_checkout_order(text) to authenticated;

-- The owner alert names the order's point, and bus parcel shipping reads "encomienda"
create or replace function private.proof_uploaded_message(target public.orders, is_late boolean)
returns text
language sql
stable
set search_path = ''
as $$
  select concat_ws(E'\n',
    case
      when target.needs_attention then '⚠️ <b>Comprobante tardío con prenda vendida · ' || target.code || '</b>'
      else '🧾 <b>Comprobante subido · ' || target.code || '</b>'
    end,
    case
      when target.needs_attention
        then 'La reserva venció y una prenda ya no está libre. Resuélvelo por WhatsApp antes de confirmar.'
      when is_late then 'Llegó después de que venció la reserva; las prendas seguían libres.'
    end,
    private.format_bs(target.items_total) || ' · ' || private.html_escape(target.customer_name) || ' · '
      || '<a href="https://wa.me/591' || target.customer_phone || '">' || target.customer_phone || '</a>',
    case target.delivery_method
      when 'pickup_point'
        then 'Recojo en ' || private.html_escape(target.pickup_city) || ' · ' || private.html_escape(target.pickup_name)
      else 'Envío por encomienda a ' || private.html_escape(target.destination_city)
    end,
    'Subido el ' || private.store_time_label(now()),
    private.admin_link('/admin/pedidos/' || target.code)
  );
$$;
