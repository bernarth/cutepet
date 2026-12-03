begin;
select plan(4);

-- A new private function keeps the default grant to public unless its migration revokes it

create function pg_temp.callable_by(role_name text)
returns text[]
language sql
as $$
  select coalesce(array_agg(p.proname::text order by p.proname), '{}')
  from pg_proc p
  where p.pronamespace = 'private'::regnamespace
    and has_function_privilege(role_name, p.oid, 'execute');
$$;

select is(pg_temp.callable_by('anon'), array['held_quantity', 'is_admin'],
  'anon only reaches what the catalog and its policies need');
select is(pg_temp.callable_by('authenticated'), array['can_upload_payment_proof', 'held_quantity', 'is_admin', 'is_permanent_user'],
  'customers only reach what the policies need');
select is(pg_temp.callable_by('service_role'), '{}'::text[],
  'service_role reaches no private function');
select ok(not has_function_privilege('authenticated', 'private.vault_value(text)', 'execute'),
  'nobody reads the Vault values through the API');

select * from finish();
rollback;
