-- MES Institute web platform · migration 1 of 4
-- Additive only: adds the Instructor and Support staff roles to the existing app_role enum.
-- Runs on its own because a new enum value can't be used in the same transaction it is added in.
alter type public.app_role add value if not exists 'instructor';
alter type public.app_role add value if not exists 'support';
