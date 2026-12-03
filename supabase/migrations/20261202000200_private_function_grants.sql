-- Functions in private created after the step 2 migrations kept the default execute grant to public,
-- so any role could call them, vault_value included. Postgres cannot take that default away per
-- schema, so every new private function revokes it itself and test 022 lists the allowed ones.
-- The RPCs, triggers and cron jobs that use these functions run as their owner and need no grant.

revoke execute on all functions in schema private from public, anon, authenticated, service_role;

-- RLS policies and the catalog_variants view call these with the caller's role
grant execute on function private.is_admin() to anon, authenticated;
grant execute on function private.held_quantity(bigint, uuid) to anon, authenticated;
grant execute on function private.can_upload_payment_proof(text) to authenticated;
