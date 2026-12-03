-- Step 8, slice 3: order status links.
-- Every order gets a random token for /mi-cuenta/pedido/:token, a page that works without a session
-- and never expires. Whoever has the link sees the code, status, pieces, total and delivery method,
-- never the name, phone, city, proof, receipt or cancel reason.
-- A volatile default fills existing rows by rewriting the table, so no audit rows are written.

alter table public.orders
  add column share_token uuid not null default gen_random_uuid(),
  add constraint orders_share_token_key unique (share_token);

create function public.order_by_share_token(token uuid)
returns table (
  code text,
  status public.order_status,
  created_at timestamptz,
  items_total numeric,
  pickup_fee numeric,
  delivery_method public.delivery_method,
  shipping_paid_by_store boolean,
  items jsonb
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
    )
  from public.orders o
  where o.share_token = token;
end;
$$;

revoke execute on function public.order_by_share_token(uuid) from public;
grant execute on function public.order_by_share_token(uuid) to anon, authenticated;

-- The payment screen shows the link, so the checkout order carries its token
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
  share_token uuid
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
    target.share_token;
end;
$$;

revoke execute on function public.my_checkout_order(text) from public, anon;
grant execute on function public.my_checkout_order(text) to authenticated;
