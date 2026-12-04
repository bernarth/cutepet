begin;
select plan(19);

select tests.set_settings('{"qr_checkout_enabled": true, "qr_image_path": "qr/test.png", "qr_expires_on": null, "reservation_minutes": 15}');
select tests.create_user('admin@test.bo') as admin_id \gset
select tests.create_user('ana@test.bo') as ana \gset
select tests.create_guest() as guest \gset
select tests.create_variant() as web_variant \gset
select tests.create_variant() as sale_variant \gset
select tests.create_variant() as late_variant \gset

select tests.reserve(:'ana', tests.items(:web_variant)) as web_order \gset
select tests.reserve(:'guest', tests.items(:late_variant)) as late_order \gset
select (tests.order_row(:'web_order')).share_token as web_token \gset
select (tests.order_row(:'late_order')).share_token as late_token \gset

select tests.authenticate_as(:'admin_id', true);
select (public.create_quick_sale(tests.items(:sale_variant), 'Bea Rojas', '76543210', 'pickup_point', pickup_point_id => tests.pickup_point_id())).id as sale_order \gset
select tests.clear_authentication();
select (tests.order_row(:'sale_order')).share_token as sale_token \gset

-- Access

select col_not_null('public', 'orders', 'share_token', 'every order has a token');
select col_is_unique('public', 'orders', 'share_token', 'tokens are unique');
select ok(has_function_privilege('anon', 'public.order_by_share_token(uuid)', 'execute'),
  'the link works without a session');
select ok(has_function_privilege('authenticated', 'public.order_by_share_token(uuid)', 'execute'),
  'and with any session');
select ok(not has_table_privilege('anon', 'public.orders', 'select'),
  'anon cannot list orders');
select ok(not has_column_privilege('authenticated', 'public.orders', 'share_token', 'update'),
  'nobody changes a token through the API');
select isnt(:'web_token'::uuid, :'late_token'::uuid, 'each order gets its own token');

-- What the link shows

select tests.authenticate_as_anon();
select is(
  (select array_agg(key order by key) from public.order_by_share_token(:'web_token') r, jsonb_object_keys(to_jsonb(r)) key),
  array['code', 'created_at', 'delivery_method', 'items', 'items_total', 'pickup_address', 'pickup_city', 'pickup_fee', 'pickup_hours', 'pickup_name', 'pickup_notice', 'shipping_paid_by_store', 'status'],
  'only the agreed fields, plus the pickup point, never name, phone, destination city, proof, receipt or cancel reason'
);
select is((select r.code from public.order_by_share_token(:'web_token') r), (tests.order_row(:'web_order')).code,
  'the token finds its order');
select is((select r.status from public.order_by_share_token(:'web_token') r), 'pending_payment'::public.order_status,
  'with its status');
select is((select jsonb_array_length(r.items) from public.order_by_share_token(:'web_token') r), 1,
  'and its pieces');
select ok((select r.items -> 0 ? 'product_name' and r.items -> 0 ? 'quantity' from public.order_by_share_token(:'web_token') r),
  'each piece has its name and quantity');
select is((select count(*)::integer from public.order_by_share_token(gen_random_uuid())), 0,
  'an unknown token finds nothing');
select is((select count(*)::integer from public.order_by_share_token(null)), 0,
  'a missing token finds nothing');
select is((select r.status from public.order_by_share_token(:'sale_token') r), 'confirmed'::public.order_status,
  'quick sales have a link too');
select tests.clear_authentication();

-- The link is current

select tests.expire_reservation(:'late_order');
select tests.authenticate_as_anon();
select is((select r.status from public.order_by_share_token(:'late_token') r), 'cancelled'::public.order_status,
  'an expired reservation shows as cancelled');
select tests.clear_authentication();

-- The payment screen gets the token

select tests.authenticate_as(:'ana');
select is((select c.share_token from public.my_checkout_order() c), :'web_token'::uuid,
  'the checkout order carries its token');
select ok((select o.share_token is not null from public.orders o where o.id = :'web_order'),
  'the customer reads the token of their own order');
select tests.clear_authentication();

select tests.authenticate_as(:'admin_id', true);
select is((select o.share_token from public.orders o where o.id = :'sale_order'), :'sale_token'::uuid,
  'the admin reads it to copy the link');
select tests.clear_authentication();

select * from finish();
rollback;
