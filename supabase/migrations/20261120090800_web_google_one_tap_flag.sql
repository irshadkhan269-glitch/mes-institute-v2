-- MES Institute web platform · migration 9
-- Feature flag for Google One Tap sign-in (off until the Google provider is configured in Supabase Auth
-- and NEXT_PUBLIC_GOOGLE_CLIENT_ID is set).
insert into public.feature_flags (key, description, enabled, audience) values
  ('auth.google_one_tap', 'Google One Tap sign-in (needs the Google provider in Supabase Auth and a Google client ID)', false, 'all')
on conflict (key) do nothing;
