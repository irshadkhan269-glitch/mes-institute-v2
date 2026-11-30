# MES Institute — Database

Supabase PostgreSQL 17, project **mes-institute** (`qyyisouaercgusqmzuag`, region ap-south-1).

The project already contained a working CRM + LMS schema (11 migrations, 16 tables, demo data). Phase 1
**extends it additively**: no table, column, policy or function from the existing schema was dropped,
renamed or rewritten. All new migrations are in `supabase/migrations/` and were applied to the live project
on 2026-11-20.

| Migration | Purpose |
|---|---|
| `20261120090000_web_roles_enum.sql` | Adds `instructor`, `support` to `app_role` |
| `20261120090100_web_platform_phase1.sql` | New enums, catalogue columns, RBAC, pricing, eligibility, assessments, certificates, orders/payments/refunds, notifications, audit logs, feature flags, RLS, audit triggers, compatibility views |
| `20261120090200_web_platform_rpcs_and_seed.sql` | RPCs (private SECURITY DEFINER impl + public SECURITY INVOKER wrapper), explicit grants, roles/permissions/flags seed, flagship metadata |
| `20261120090300_web_anon_private_usage.sql` | `USAGE` on `private` for anon after verifying only 3 functions are anon-executable |
| `20261120090400_web_anon_catalogue_select.sql` | Table-level `SELECT` for anon on `courses`, `course_modules`, `cohorts` (RLS still limits rows) |
| `20261120090500_web_split_catalogue_policies.sql` | Separate anon vs member read policies for pricing/eligibility |
| `20261120090600_web_permission_policies.sql` | Permission-based policies so the Settings permission matrix takes effect on legacy academic tables and the `materials` bucket |
| `20261120090700_web_fk_indexes.sql` | Covering indexes for 12 foreign keys flagged by the performance advisor |
| `20261120090800_web_google_one_tap_flag.sql` | `auth.google_one_tap` feature flag (later removed) |
| `20261120090900_web_remove_google_one_tap_flag.sql` | Removes that flag — Google sign-in was dropped at the owner's request |
| `20261120091000_web_magic_checkout_flag.sql` | `payments.magic_checkout` flag (on): Razorpay Magic Checkout; off = Standard Checkout |
| `20261121085310_web_reorder_permissions.sql` | `move_lesson` / `move_module` also accept `lessons.manage` / `courses.manage` (Instructors can reorder lessons) |
| `20261121085313_web_shared_rate_limit.sql` | `private.rate_limits` + `rate_limit_hit()` (service role only) — shared rate limiting across instances |
| `20261121090139_web_promo_codes.sql` | `promo_codes`, `promo_redemptions`, `orders.promo_code_id / discount_paise / list_amount_paise`, `promotions.manage` permission, `quote_promo_code()`, redemption recorded in `fulfil_order` |

## Requested tables → actual tables

| Requested | Implemented as | Notes |
|---|---|---|
| profiles | `profiles` (staff) + `students` (learners) | Existing split: staff profiles carry `app_role`; learner profile rows are created by the `handle_new_user` trigger on sign-up |
| roles, permissions | `roles`, `permissions` | New. Seeded with 10 roles and 17 permissions |
| user_roles | `user_roles` (+ `profiles.role`) | `profiles.role` is the primary staff role; `user_roles` adds extra grants |
| — | `role_permissions` | New join table; editable only with `settings.manage` |
| courses | `courses` | Existing + new columns: `delivery`, `level`, `category`, `duration_label`, `access_days`, `eligibility_summary`, `certificate_min_progress`, `certificate_requires_assessment`, `instructor_name`, `instructor_bio`, `is_flagship`, `published_at` |
| course_modules | `course_modules` | Existing |
| lessons | `lessons` | Existing + `video_provider`, `video_ref`, `duration_seconds`, `is_preview` |
| course_pricing | `course_pricing` | New. Models: free, one_time, subscription, eligibility; amount ↔ model constraints |
| course_eligibility_rules | `course_eligibility_rules` (+ `eligibility_requests`) | New. Rules are public (disclosed before enrolment); requests are per student |
| batches | `cohorts` (view `batches`) | Existing table; `security_invoker` view provides the requested name |
| batch_members | `enrolments` (view `batch_members`) | Existing |
| enrollments | `enrolments` (view `enrollments`) | Existing; cohort-based seat requests → confirmation |
| entitlements | `course_access` (view `entitlements`) | Existing; source = staff / payment / free; optional `ends_at` (access period) |
| lesson_progress | `lesson_progress` | Existing (position, watched seconds, completion) |
| live_sessions | `cohort_sessions` (view `live_sessions`) | Existing; `join_url` must be https |
| attendance | `attendance` | Existing |
| assessments, questions, assessment_attempts | same names | New. Questions are staff-readable only; students get questions without answers via RPC |
| certificates | `certificates` | New. Unique per student+course; public verification by number |
| orders, payments, refunds | same names | New. Client writes revoked; written only by the service role |
| — | `payment_events` | New. Webhook idempotency (unique provider + event_id) |
| enquiries | `leads` (view `enquiries` = website channel) | Existing CRM; website form writes through `submit_enquiry` |
| notifications | `notifications` | New |
| audit_logs | `audit_logs` | New. Append-only via triggers on 14 tables |
| feature_flags | `feature_flags` | New. Module and auth toggles; public read, `settings.manage` write |

## Access model

- **Anonymous:** published courses, their modules, active pricing, active eligibility rules, open batches,
  feature flags; RPCs `course_outline`, `submit_enquiry`, `verify_certificate`. Nothing else.
- **Students:** own student row, own access/enrolments/progress/attempts/certificates/orders/notifications;
  lessons and materials only for courses in `private.my_course_ids()` (active enrolment or unexpired,
  unrevoked `course_access`).
- **Staff:** existing helpers (`is_staff`, `is_admin`, `has_full_lead_access`, `can_manage_academics`,
  `team_member_ids`) are unchanged. New `private.has_permission(text)` checks `profiles.role`/`user_roles`
  against `role_permissions`; super admins always pass. New policies are *additional* permissive policies,
  so no existing access was removed.
- **Service role (server only):** orders, payments, refunds, payment events, `fulfil_order`.

## Key RPCs

| Function | Who | What |
|---|---|---|
| `my_access()` | authenticated | is_staff, is_student, role, permissions[] — used by the app's data access layer |
| `course_outline(course)` | anon, authenticated | Module + lesson titles for published content (no bodies/video refs) |
| `submit_enquiry(...)` | anon, authenticated | Validates, requires consent, rate-limits per contact (3 / 15 min), inserts a website lead, returns reference |
| `enrol_free_course(course)` | authenticated | Grants `course_access` (source free) if an active free price exists and eligibility is satisfied |
| `request_eligibility(course, note)` | authenticated | Creates/updates an eligibility request; approval by staff auto-grants access (trigger) |
| `request_enrolment(cohort)` / `cancel_enrolment_request` | authenticated | Existing seat-request flow for live batches |
| `save_lesson_position`, `touch_lesson`, `set_lesson_complete` | authenticated | Playback resume + completion (access re-checked) |
| `assessment_for_attempt(id)` / `submit_assessment(id, answers)` | authenticated | Questions without answers; server-side scoring, attempt limits, review reveal rules |
| `course_progress(course)` / `claim_certificate(course)` | authenticated | Completion criteria (lesson % + final assessments) and certificate issuance |
| `verify_certificate(no)` | anon | Public verification |
| `fulfil_order(...)` | service_role | Idempotent: payment row, order paid, access grant, notification |
| `admin_overview()` | `overview.view` | Dashboard counters |
| `quote_promo_code(code, pricing)` | authenticated | Server-computed discount for a promo code against one purchasable price; generic refusal reasons; 10 quotes / 10 min per student |
| `rate_limit_hit(key, limit, window)` | service_role | Atomic fixed-window counter for the app's shared rate limiter (keys are pre-hashed) |

## Payment idempotency

1. `orders.idempotency_key` is unique (hash of student | course | price | amount | checkout mode | promo code) → retries reuse the order.
2. `payments.provider_payment_id` is unique → the client verify call and the webhook can both run.
3. `fulfil_order` locks the order row (`FOR UPDATE`), returns early if already paid, checks the amount.
4. `payment_events (provider, event_id)` is unique → duplicate webhook deliveries are ignored.

## Advisor status (2026-11-20)

- Security: `payment_events` has RLS with no policies (intentional — service role only); leaked-password protection is off (dashboard setting, see DEPLOYMENT.md).
- Performance: "multiple permissive policies" on legacy academic tables — the deliberate cost of adding permission-based policies *alongside* the existing ones instead of rewriting them. Consolidate in a later phase if query volume warrants. "Unused index" notices are expected on a new schema.
- Reordering: `move_module` / `move_lesson` accept the legacy academic roles *or* the permission matrix (`courses.manage` / `lessons.manage`) since migration `20261121085310`.
- 2026-11-21: `private.rate_limits` shows "RLS enabled, no policy" (intended — only the service-role function touches it). No new warnings from the promo-code tables.

## Demo data in the live project

The existing project contains demo rows created before this phase (labelled "DEMO", e.g. *DEMO · Weekend
batch*, *DEMO lesson 1.1*). The public site shows them as-is because they are real records. Replace them
in the admin panel before launch.

## Regenerating types

`src/lib/database.types.ts` was generated from the live schema. Regenerate after schema changes
(Supabase CLI: `supabase gen types typescript --project-id qyyisouaercgusqmzuag > src/lib/database.types.ts`).
