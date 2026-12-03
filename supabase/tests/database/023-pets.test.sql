begin;
select plan(24);

select tests.create_user('ana@test.bo') as ana \gset
select tests.create_user('bea@test.bo') as bea \gset
select tests.create_user('admin@test.bo') as admin_id \gset
select tests.create_guest() as guest \gset
select id as dog from public.pet_types where slug = 'perro' \gset

create function pg_temp.add_pet(pet_name text, back_length numeric default 30)
returns bigint
language sql
as $$
  insert into public.pets (name, pet_type_id, back_length_cm)
  values (pet_name, (select id from public.pet_types where slug = 'perro'), back_length)
  returning id;
$$;

-- Access

select ok(not has_table_privilege('anon', 'public.pets', 'select,insert,update,delete'),
  'anon has no access to pets');
select ok(not has_column_privilege('authenticated', 'public.pets', 'owner_id', 'update'),
  'nobody moves a pet to another owner');
select is((select c.relrowsecurity from pg_class c where c.oid = 'public.pets'::regclass), true,
  'pets have RLS on');
select ok(not has_function_privilege('authenticated', 'private.enforce_pet_limit()', 'execute'),
  'customers cannot call the limit trigger');

-- Owner

select tests.authenticate_as(:'ana');
select pg_temp.add_pet('Luna') as luna \gset
select is((select owner_id from public.pets where id = :luna), :'ana'::uuid,
  'a new pet belongs to whoever adds it');
select lives_ok(format($$update public.pets set name = 'Luna Bella', neck_cm = 28.5 where id = %s$$, :luna),
  'the owner edits a pet');
select is((select name from public.pets where id = :luna), 'Luna Bella', 'with the new name');
select throws_ok(
  format($$insert into public.pets (owner_id, name, pet_type_id, back_length_cm) values (%L, 'Toby', %s, 30)$$, :'bea', :dog),
  '42501', null, 'nobody adds a pet for someone else');
select throws_ok($$select pg_temp.add_pet('Sin largo', null)$$, '23502', null,
  'the back length is required');
select throws_ok($$select pg_temp.add_pet('Largo', 250)$$, '23514', null,
  'measurements must be believable');
select throws_ok($$select pg_temp.add_pet('   ')$$, '23514', null,
  'the name cannot be blank');
select tests.clear_authentication();

-- Others

select tests.authenticate_as(:'bea');
select is((select count(*)::integer from public.pets), 0, 'another customer sees no pets of Ana');
select is_empty(format('update public.pets set name = %L where id = %s returning id', 'Mía', :luna),
  'nor edits them');
select is_empty(format('delete from public.pets where id = %s returning id', :luna),
  'nor deletes them');
select tests.clear_authentication();

select tests.authenticate_as(:'admin_id', true);
select is((select count(*)::integer from public.pets), 0, 'admins cannot read pets');
select tests.clear_authentication();

select tests.authenticate_as_guest(:'guest');
select throws_ok($$select pg_temp.add_pet('Michi')$$, '42501', null, 'a guest cannot keep pets');
select tests.clear_authentication();

-- A guest token never reads the pets of the account it claims to be
select set_config('request.jwt.claims', json_build_object('sub', :'ana', 'role', 'authenticated', 'is_anonymous', true)::text, true);
set local role authenticated;
select is((select count(*)::integer from public.pets), 0, 'a token marked anonymous sees no pets');
select tests.clear_authentication();

select set_config('request.jwt.claims', json_build_object('sub', :'ana', 'role', 'authenticated')::text, true);
set local role authenticated;
select is((select count(*)::integer from public.pets), 0, 'a token without the anonymous claim is not trusted');
select tests.clear_authentication();

-- Limit

select tests.authenticate_as(:'ana');
select pg_temp.add_pet('Pet ' || n) from generate_series(2, 10) n;
select is((select count(*)::integer from public.pets), 10, 'a customer keeps up to 10 pets');
select throws_ok($$select pg_temp.add_pet('Once')$$, 'P0001', 'PET_LIMIT_REACHED', 'the 11th is refused');
select lives_ok(format('delete from public.pets where id = %s', :luna), 'the owner deletes a pet');
select lives_ok($$select pg_temp.add_pet('Nueva')$$, 'which frees a place');
select tests.clear_authentication();

-- Deleted users

select is((select count(*)::integer from public.pets where owner_id = :'ana'), 10, 'Ana has 10 pets');
delete from auth.users where id = :'ana';
select is((select count(*)::integer from public.pets where owner_id = :'ana'), 0, 'pets go with their user');

select * from finish();
rollback;
