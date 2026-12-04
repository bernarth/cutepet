-- Step 9: pickup points cleanup, after the slice 4d app is deployed everywhere.
-- The old single point in settings is gone; every point lives in pickup_points.
-- A pickup order must name its point. The fallback to the first active point is removed.

alter table public.settings
  drop column pickup_address,
  drop column pickup_hours,
  drop column pickup_notice,
  drop column pickup_fee;

create or replace function private.create_order(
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
    where pp.active and pp.id = create_order.pickup_point_id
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
