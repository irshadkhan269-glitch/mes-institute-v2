-- MES Institute web platform · migration 10
-- Google One Tap sign-in was removed at the owner's request; drop its (unused, disabled) feature flag.
delete from public.feature_flags where key = 'auth.google_one_tap';
