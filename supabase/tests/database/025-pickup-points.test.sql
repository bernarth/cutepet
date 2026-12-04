begin;
select plan(22);

select tests.set_settings('{"qr_checkout_enabled": true, "qr_image_path": "qr/test.png", "qr_expires_on": null, "free_pickup_min_items": 3}');

-- Known points only: the ones already in the database step aside for this test
update public.pickup_points set active = false;
insert into public.pickup_points (name, city, address, hours, notice, fee, sort_order)
values ('Paquetería Central', 'La Paz', 'Av. Montes 100', 'Lun a sáb 9:00 a 18:00', 'Cobra extra después de una semana', 2, 1)
returning id as la_paz \gset
insert into public.pickup_points (name, city, address, hours, notice, fee, sort_order)
values ('Paquetería Ceja', 'El Alto', 'Calle 1 de la Ceja', 'Lun a vie 8:00 a 17:00', '', 3, 0)
returning id as el_alto \gset
insert into public.pickup_points (name, city, address, fee, active)
values ('Cerrada', 'La Paz', 'Calle cerrada', 2, false)
returning id as closed_point \gset

select tests.create_variant(price => 100, stock => 5) as variant \gset
select tests.create_user('ana@test.bo') as customer \gset
select tests.create_user('admin@test.bo') as admin_id \gset

-- Who reads and writes points

select tests.authenticate_as_anon();
select is(
  (select array_agg(name order by sort_order) from public.pickup_points),
  array['Paquetería Ceja', 'Paquetería Central'],
  'the store sees only active points');
select tests.authenticate_as(:'admin_id', true);
select ok((select count(*) from public.pickup_points where id = :closed_point) = 1,
  'the admin also sees inactive points');
select lives_ok(
  format($$update public.pickup_points set fee = 3.5 where id = %s$$, :closed_point),
  'the admin edits a point');
select throws_ok(
  format($$delete from public.pickup_points where id = %s$$, :closed_point), '42501', null,
  'points are never deleted, not even by the admin');
select tests.authenticate_as(:'customer');
select throws_ok(
  $$insert into public.pickup_points (name, city, fee) values ('Mía', 'La Paz', 0)$$, '42501', null,
  'customers cannot add points');
update public.pickup_points set fee = 0;
select tests.clear_authentication();
select is((select fee from public.pickup_points where id = :la_paz), 2.00::numeric,
  'customers cannot change points');

select is(
  (select (new_data ->> 'fee')::numeric from public.audit_log
   where table_name = 'pickup_points' and record_id = :closed_point::text and action = 'update'),
  3.5, 'point changes are audited');

select tests.authenticate_as(:'admin_id', true);
select lives_ok(
  format($$update public.pickup_points set maps_url = 'https://maps.app.goo.gl/abc', video_url = 'https://vm.tiktok.com/abc' where id = %s$$, :closed_point),
  'the admin adds the map and video links');
select throws_ok(
  format($$update public.pickup_points set maps_url = 'javascript:alert(1)' where id = %s$$, :closed_point), '23514', null,
  'links must be https, so they never run code in the page');
select tests.clear_authentication();

-- Orders keep their own copy of the point

select tests.authenticate_as(:'customer');
select (public.reserve_order(tests.items(:variant), 'Ana Pérez', '71234567', 'pickup_point',
  pickup_point_id => :el_alto)).id as el_alto_order \gset
select tests.clear_authentication();

select is(
  (select row(o.pickup_point_id, o.pickup_name, o.pickup_city, o.pickup_address, o.pickup_hours, o.pickup_notice, o.pickup_fee)::text
   from public.orders o where o.id = :'el_alto_order'),
  row(:el_alto, 'Paquetería Ceja', 'El Alto', 'Calle 1 de la Ceja', 'Lun a vie 8:00 a 17:00', '', 3.00::numeric(10, 2))::text,
  'the order copies the chosen point and pays its fee');

update public.pickup_points set address = 'Otra dirección', fee = 5 where id = :el_alto;
select is((tests.order_row(:'el_alto_order')).pickup_address, 'Calle 1 de la Ceja',
  'editing the point never changes past orders');
select is((tests.order_row(:'el_alto_order')).pickup_fee, 3.00::numeric, 'nor what they pay');

select tests.authenticate_as(:'customer');
select (public.reserve_order(
  jsonb_build_array(jsonb_build_object('variant_id', :variant, 'quantity', 3)),
  'Ana Pérez', '71234567', 'pickup_point', pickup_point_id => :la_paz)).id as free_order \gset
select tests.clear_authentication();
select is((tests.order_row(:'free_order')).pickup_fee, 0.00::numeric,
  'the free pickup rule applies to every point');

select tests.authenticate_as(:'customer');
select throws_ok(
  format($$select public.reserve_order(%L::jsonb, 'Ana Pérez', '71234567', 'pickup_point', pickup_point_id => %s)$$,
    tests.items(:variant), :closed_point),
  'P0001', 'PICKUP_POINT_UNAVAILABLE', 'an inactive point cannot be chosen');
select throws_ok(
  format($$select public.reserve_order(%L::jsonb, 'Ana Pérez', '71234567', 'pickup_point', pickup_point_id => 999999)$$,
    tests.items(:variant)),
  'P0001', 'PICKUP_POINT_UNAVAILABLE', 'nor a point that does not exist');

select (public.reserve_order(tests.items(:variant), 'Ana Pérez', '71234567', 'bus_parcel', 'Oruro', 'Ana Pérez',
  pickup_point_id => :la_paz)).id as parcel_order \gset
select is(
  (select num_nulls(o.pickup_point_id, o.pickup_name, o.pickup_city, o.pickup_address, o.pickup_hours, o.pickup_notice)
   from public.orders o where o.id = :'parcel_order'),
  6, 'bus parcel orders ignore the point');

select throws_ok(
  format($$select public.reserve_order(%L::jsonb, 'Ana Pérez', '71234567', 'pickup_point')$$, tests.items(:variant)),
  'P0001', 'PICKUP_POINT_UNAVAILABLE', 'a pickup order must name its point');
select tests.clear_authentication();
select is(
  (select count(*)::integer from information_schema.columns
   where table_schema = 'public' and table_name = 'settings' and column_name like 'pickup\_%'),
  0, 'the old single pickup point is gone from settings');

select tests.authenticate_as(:'admin_id', true);
select (public.create_quick_sale(tests.items(:variant), 'Bea Rojas', '76543210', 'pickup_point',
  pickup_point_id => :la_paz)).id as quick_order \gset
select tests.clear_authentication();
select is((tests.order_row(:'quick_order')).pickup_name, 'Paquetería Central',
  'quick sales keep the chosen point too');

select throws_ok(
  format($$update public.orders set pickup_name = null where id = %L$$, :'quick_order'), '23514', null,
  'a pickup order always has its point');

-- Where the point is shown

select is(
  (select row(r.pickup_name, r.pickup_city)::text from public.order_by_share_token((tests.order_row(:'el_alto_order')).share_token) r),
  row('Paquetería Ceja', 'El Alto')::text,
  'the order link shows the order''s point');

select matches(
  private.proof_uploaded_message(tests.order_row(:'el_alto_order'), false),
  E'\nRecojo en El Alto · Paquetería Ceja\n',
  'the owner alert names the order''s point');

select * from finish();
rollback;
