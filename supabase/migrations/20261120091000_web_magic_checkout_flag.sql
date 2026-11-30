-- MES Institute web platform · migration 11
-- Razorpay Magic Checkout (1-click) is the chosen checkout. It needs Magic Checkout activated on the
-- Razorpay account; switch this flag off to fall back to Standard Checkout. Payments as a whole remain
-- controlled by module.payments (off).
insert into public.feature_flags (key, description, enabled, audience) values
  ('payments.magic_checkout', 'Razorpay Magic Checkout (1-click). Needs Magic Checkout activated by Razorpay; turn off to use Standard Checkout', true, 'all')
on conflict (key) do nothing;
