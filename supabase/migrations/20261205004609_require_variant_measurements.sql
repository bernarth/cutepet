-- Every variant shows its own neck, chest and back length, so all three are required.
-- The size tolerance only fed the product page fit check, which is gone, so its columns go too.
-- Both views read variants, so they are dropped and created again with the same definition.

drop view public.catalog_products;
drop view public.catalog_variants;

alter table public.variants
  alter column neck_cm set not null,
  alter column chest_cm set not null,
  alter column back_length_cm set not null,
  drop column tolerance_cm;

alter table public.settings
  drop column size_tolerance_cm;

create view public.catalog_variants with (security_invoker = true) as
select
  v.id,
  v.product_id,
  v.size_id,
  v.neck_cm,
  v.chest_cm,
  v.back_length_cm,
  v.stock,
  greatest(v.stock - private.held_quantity(v.id), 0) as available_stock
from public.variants v;

revoke all on public.catalog_variants from anon, authenticated;
grant select on public.catalog_variants to anon, authenticated;

-- catalog_status is declared in display order, so ordering by it lists available items first.
-- size_ids holds the sizes that still have stock, reserved or not, for the size filter.
create view public.catalog_products with (security_invoker = true) as
select
  p.id,
  p.name,
  p.slug,
  p.description,
  p.pet_type_id,
  p.category_id,
  p.price,
  p.is_featured,
  p.created_at,
  case
    when totals.available_units > 0 then 'available'
    when totals.stock_units > 0 then 'reserved'
    else 'sold_out'
  end::public.catalog_status as catalog_status,
  totals.size_ids
from public.products p
cross join lateral (
  select
    sum(cv.stock) as stock_units,
    sum(cv.available_stock) as available_units,
    coalesce(array_agg(cv.size_id order by cv.size_id) filter (where cv.stock > 0), '{}') as size_ids
  from public.catalog_variants cv
  where cv.product_id = p.id
) totals
where totals.stock_units is not null;

revoke all on public.catalog_products from anon, authenticated;
grant select on public.catalog_products to anon, authenticated;
