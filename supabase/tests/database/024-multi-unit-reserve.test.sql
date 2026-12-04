begin;
select plan(7);

select tests.set_settings('{"qr_checkout_enabled": true, "qr_image_path": "qr/test.png", "qr_expires_on": null, "reservation_minutes": 15, "pickup_fee": 2, "free_pickup_min_items": 3}');
select tests.create_variant(price => 80, stock => 3) as variant \gset
select tests.create_user('a@test.bo') as customer_a \gset
select tests.create_user('b@test.bo') as customer_b \gset

select tests.reserve(:'customer_a',
  jsonb_build_array(jsonb_build_object('variant_id', :variant, 'quantity', 2))) as order_a \gset

select is((tests.order_row(:'order_a')).items_total, 160.00::numeric, 'two units of one size cost twice the price');
select is((select quantity from public.order_items where order_id = :'order_a'), 2, 'the order keeps the chosen quantity');
select is((select available_stock from public.catalog_variants where id = :variant), 1,
  'both units are held, one stays free');

select tests.authenticate_as(:'customer_b');
select is(
  tests.error_detail(format('select public.reserve_order(%L::jsonb, %L, %L, %L, pickup_point_id => tests.pickup_point_id())',
    jsonb_build_array(jsonb_build_object('variant_id', :variant, 'quantity', 2)), 'Eva', '71234567', 'pickup_point')),
  jsonb_build_object('sold', '[]'::jsonb, 'reserved', jsonb_build_array(:variant)),
  'another customer cannot take more units than are free');
select is(
  tests.error_detail(format('select public.reserve_order(%L::jsonb, %L, %L, %L, pickup_point_id => tests.pickup_point_id())',
    jsonb_build_array(jsonb_build_object('variant_id', :variant, 'quantity', 4)), 'Eva', '71234567', 'pickup_point')),
  jsonb_build_object('sold', jsonb_build_array(:variant), 'reserved', '[]'::jsonb),
  'more units than in stock count as sold');
select tests.clear_authentication();

select tests.reserve(:'customer_b', tests.items(:variant)) as order_b \gset

select is((tests.order_row(:'order_b')).status, 'pending_payment', 'the free unit can still be reserved');
select is((select available_stock from public.catalog_variants where id = :variant), 0,
  'every unit is now held');

select * from finish();
rollback;
