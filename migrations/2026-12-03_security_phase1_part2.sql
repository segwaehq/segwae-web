-- Security Phase 1, PART 2 of 2 (2026-12-03) — the lockdown.
--
-- RUN ORDER:  1) ..._part1.sql  →  2) deploy the web app  →  3) THIS file
-- Do NOT run this before the web app is deployed: the old profile page reads
-- private columns directly and would break.
-- Safe to re-run. Runs as one transaction: all of it applies, or none of it.
--
-- Installed apps keep working. Verified against every users/orders write and
-- every RPC call in both repos (web + Flutter) on 2026-12-03.

begin;

-- A. users: signed-in users may edit ONLY their own profile fields -------------
-- Before: authenticated could INSERT/UPDATE/DELETE every column of their own
-- row, including is_admin / is_writer / is_job_manager / subscription_tier.
-- RLS still limits every write to the caller's own row.

revoke all on table public.users from anon, authenticated;

-- Signed-in reads unchanged for now (Phase 2 narrows these after the app update).
grant select on table public.users to authenticated;

-- Exactly the columns the app and the website save (nothing else).
grant update (
  name, title, email, phone, bio, portfolio_or_website_link,
  profile_image_url, cover_image_url, resume_file_url,
  profile_video_url, profile_video_thumb_url,
  years_experience, open_to_work, job_seeking_status,
  preferred_work_mode, preferred_job_type,
  is_profile_complete, profile_completion_percentage, updated_at
) on table public.users to authenticated;
-- NOT granted (server / owner-rights functions only): id, username,
-- custom_username (via set_custom_username), is_admin, is_writer,
-- is_job_manager, subscription_tier, subscription_expiry,
-- deletion_requested_at, deletion_scheduled_for, created_at.
-- No INSERT/DELETE: rows are created by the signup trigger and removed by the
-- account-deletion job.


-- B. users: people without an account see only public profile columns ----------
grant select (
  id, name, title, bio, username, custom_username,
  profile_image_url, cover_image_url,
  is_profile_complete, profile_completion_percentage,
  created_at, updated_at
) on table public.users to anon;
-- Email, phone, links, resume, video, role flags and plan are no longer
-- readable without an account. Public profiles go through get_public_profile().


-- C. The all-users view bypassed row-level security; nothing uses it -----------
revoke all on table public.profile_completion_by_handle from anon, authenticated;


-- D. Orders: no direct edits from the app (create_order / cancel_order still work)
revoke insert, update, delete, truncate on table public.orders      from anon, authenticated;
revoke insert, update, delete, truncate on table public.order_items from anon, authenticated;


-- E. Functions --------------------------------------------------------------
-- Supabase lets EVERYONE (incl. people without an account) run every function
-- by default. Each group below is set explicitly.

-- E1. Server only (the website calls these with its server key, or nobody does).
revoke all on function public.update_order_status(uuid, text, text, text)                         from public, anon, authenticated;
revoke all on function public.update_order_status_with_history(uuid, text, uuid, text, text, text) from public, anon, authenticated;
revoke all on function public.update_order_address(uuid, jsonb, uuid)                             from public, anon, authenticated;
revoke all on function public.update_order_admin_notes(uuid, text, uuid)                          from public, anon, authenticated;
revoke all on function public.update_order_item(uuid, integer, integer, uuid)                     from public, anon, authenticated;
revoke all on function public.create_notification(uuid, text, text, text, uuid, text, text, jsonb) from public, anon, authenticated;
revoke all on function public.execute_scheduled_account_deletions()                               from public, anon, authenticated;
revoke all on function public.is_user_admin(uuid)                                                 from public, anon, authenticated;
revoke all on function public.update_bug_report_status(uuid, text, text)                          from public, anon, authenticated;
revoke all on function public.check_contact_rate_limit(text)                                      from public, anon, authenticated;
revoke all on function public.generate_order_number()                                             from public, anon, authenticated;
revoke all on function public.generate_unique_username(text)                                      from public, anon, authenticated;

grant execute on function public.update_order_status(uuid, text, text, text)                         to service_role;
grant execute on function public.update_order_status_with_history(uuid, text, uuid, text, text, text) to service_role;
grant execute on function public.update_order_address(uuid, jsonb, uuid)                             to service_role;
grant execute on function public.update_order_admin_notes(uuid, text, uuid)                          to service_role;
grant execute on function public.update_order_item(uuid, integer, integer, uuid)                     to service_role;
grant execute on function public.create_notification(uuid, text, text, text, uuid, text, text, jsonb) to service_role;
grant execute on function public.execute_scheduled_account_deletions()                               to service_role;
grant execute on function public.is_user_admin(uuid)                                                 to service_role;
grant execute on function public.update_bug_report_status(uuid, text, text)                          to service_role;
grant execute on function public.check_contact_rate_limit(text)                                      to service_role;
grant execute on function public.generate_order_number()                                             to service_role;
grant execute on function public.generate_unique_username(text)                                      to service_role;

-- E2. Signed-in users only (each one acts on the caller's own data via auth.uid()).
do $$
declare
  fn text;
begin
  foreach fn in array array[
    'public.calculate_profile_completion_for(uuid)',
    'public.cancel_account_deletion()',
    'public.cancel_order(uuid)',
    'public.check_connection_exists(uuid)',
    'public.create_order(jsonb, integer, integer, text, jsonb)',
    'public.delete_connection(uuid)',
    'public.delete_fcm_token(text)',
    'public.delete_notification(uuid)',
    'public.delete_social_link_by_id(uuid)',
    'public.get_bug_report_stats()',
    'public.get_connection_count(uuid)',
    'public.get_my_bug_reports(integer, integer)',
    'public.get_my_notifications(integer, integer, boolean)',
    'public.get_my_orders(integer, integer, text)',
    'public.get_notification_count()',
    'public.get_order_details(uuid)',
    'public.get_profile_by_handle(text)',
    'public.get_today_application_count(uuid)',
    'public.get_user_connections(uuid, integer, integer, text, boolean)',
    'public.is_admin()',
    'public.mark_all_notifications_as_read()',
    'public.mark_notification_as_read(uuid)',
    'public.reorder_platforms(jsonb)',
    'public.request_account_deletion()',
    'public.save_connection(uuid)',
    'public.save_fcm_token(text, text, text, text)',
    'public.set_custom_username(text)',
    'public.submit_bug_report(text, jsonb, text, text)',
    'public.toggle_connection_favorite(uuid)',
    'public.toggle_social_link_enabled(uuid, boolean)',
    'public.update_my_profile_completion()',
    'public.update_social_link_by_id(uuid, text, text, boolean)',
    'public.upsert_social_link_by_platform(text, text, boolean)',
    'public.upsert_web_preferences(text, text, boolean, boolean, boolean, boolean, boolean)'
  ]
  loop
    execute format('revoke all on function %s from public, anon', fn);
    execute format('grant execute on function %s to authenticated, service_role', fn);
  end loop;
end
$$;

-- E3. Still open to everyone (harmless or needed before sign-in):
--   get_public_profile, check_username_availability, get_enabled_platforms,
--   _has_value, _looks_like_url, _normalize_platform, _normalize_username.
--   consume_match_score / refund_match_score were already server-only.

commit;
