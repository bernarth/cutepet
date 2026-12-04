-- Step 9: the public pickup points page shows two optional links per point.
-- A Google Maps link and a TikTok video on how to get there. Links only, never embedded.
-- Empty means no button. Only https links, so a link can never run code in the page.

alter table public.pickup_points
  add column maps_url text not null default ''
    check (maps_url = '' or (maps_url ~ '^https://[^\s]+$' and char_length(maps_url) <= 500)),
  add column video_url text not null default ''
    check (video_url = '' or (video_url ~ '^https://[^\s]+$' and char_length(video_url) <= 500));

grant insert (maps_url, video_url), update (maps_url, video_url)
  on public.pickup_points to authenticated;
