-- MES Institute web platform · migration 4
-- Verified beforehand: no function in schema private is executable by PUBLIC; anon can execute only
-- course_outline_impl, submit_enquiry_impl and verify_certificate_impl (granted in migration 3).
grant usage on schema private to anon;
alter default privileges in schema private revoke execute on functions from public;
