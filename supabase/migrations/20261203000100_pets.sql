-- Step 8, slice 4: my pets.
-- A Google account saves up to 10 pets with their measurements, to fill the size calculator and
-- later the custom request form. Guests cannot keep pets and admins cannot read them.
-- Pets are personal notes, so a delete is real and nothing is audited. They go with their user.

create table public.pets (
  id bigint generated always as identity primary key,
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 40),
  pet_type_id bigint not null references public.pet_types (id),
  back_length_cm numeric(5, 1) not null check (back_length_cm > 0 and back_length_cm < 200),
  chest_cm numeric(5, 1) check (chest_cm > 0 and chest_cm < 200),
  neck_cm numeric(5, 1) check (neck_cm > 0 and neck_cm < 200),
  created_at timestamptz not null default now()
);

create index pets_owner_id_idx on public.pets (owner_id);
create index pets_pet_type_id_idx on public.pets (pet_type_id);

alter table public.pets enable row level security;

revoke all on public.pets from anon, authenticated;
grant select, insert, delete on public.pets to authenticated;
grant update (name, pet_type_id, back_length_cm, chest_cm, neck_cm) on public.pets to authenticated;

-- The policy calls it with the caller's role
grant execute on function private.is_permanent_user() to authenticated;

create policy "only google accounts keep pets" on public.pets
  as restrictive
  for all to authenticated
  using ((select private.is_permanent_user()))
  with check ((select private.is_permanent_user()));

create policy "owner reads pets" on public.pets
  for select to authenticated
  using (owner_id = (select auth.uid()));
create policy "owner adds pets" on public.pets
  for insert to authenticated
  with check (owner_id = (select auth.uid()));
create policy "owner updates pets" on public.pets
  for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));
create policy "owner deletes pets" on public.pets
  for delete to authenticated
  using (owner_id = (select auth.uid()));

-- The lock makes two inserts at the same time count one after the other
create function private.enforce_pet_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform pg_advisory_xact_lock(hashtextextended('pets:' || new.owner_id::text, 0));

  if (select count(*) from public.pets p where p.owner_id = new.owner_id) >= 10 then
    perform private.raise_error('PET_LIMIT_REACHED');
  end if;

  return new;
end;
$$;

revoke execute on function private.enforce_pet_limit() from public;

create trigger pets_limit
  before insert on public.pets
  for each row execute function private.enforce_pet_limit();
