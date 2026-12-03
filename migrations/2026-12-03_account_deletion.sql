-- Account deletion (2026-12-03). Run once in the Supabase SQL editor. Safe to re-run.
--
-- Replaces the broken execute_scheduled_account_deletions() (it read columns that
-- don't exist, so no account was ever deleted). The daily Vercel job
-- /api/cron/account-deletions deletes the person's FILES first (Storage API + R2;
-- SQL can't delete Storage files), then calls this function, which deletes
-- everything else in ONE transaction: all of it happens, or none of it.
--
-- What happens to the person's data:
--   kept, unlinked  orders + order items (fulfilment / records; shown as guest orders)
--   deleted         the users row and their sign-in (auth.users); profile, links,
--                   preferences, resumes, connections (both directions), notifications,
--                   device tokens, bug reports, AI entitlements/payments/history,
--                   Match Score usage; companies they own with those companies' jobs,
--                   email templates and the applications to those jobs; jobs they
--                   posted; their own job applications; emails/interviews they sent.

create or replace function public.delete_user_account(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $function$
DECLARE
  v_companies uuid[];
  v_jobs      uuid[];
  v_apps      uuid[];
  v_templates uuid[];
BEGIN
  -- Only accounts whose 48-hour grace period has ended (and weren't cancelled).
  -- Locks the row so a "Cancel deletion" arriving now waits for this to finish.
  PERFORM 1 FROM public.users
   WHERE id = p_user_id
     AND deletion_scheduled_for IS NOT NULL
     AND deletion_scheduled_for <= now()
   FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'NOT_DUE: % is not scheduled for deletion yet', p_user_id;
  END IF;

  -- Keep store orders for fulfilment/records, detached from the account.
  UPDATE public.orders SET user_id = NULL WHERE user_id = p_user_id;

  -- Hiring data, children first. Done explicitly so deletion never depends on
  -- (or gets blocked by) how each foreign key is configured.
  SELECT coalesce(array_agg(id), '{}') INTO v_companies
    FROM public.companies WHERE owner_id = p_user_id;

  SELECT coalesce(array_agg(id), '{}') INTO v_jobs
    FROM public.jobs WHERE posted_by = p_user_id OR company_id = ANY (v_companies);

  SELECT coalesce(array_agg(id), '{}') INTO v_apps
    FROM public.job_applications WHERE applicant_id = p_user_id OR job_id = ANY (v_jobs);

  SELECT coalesce(array_agg(id), '{}') INTO v_templates
    FROM public.email_templates WHERE company_id = ANY (v_companies);

  DELETE FROM public.interview_schedules
   WHERE scheduled_by = p_user_id OR application_id = ANY (v_apps);

  DELETE FROM public.application_emails
   WHERE sent_by = p_user_id OR application_id = ANY (v_apps);

  -- Other companies' sent-email log entries may point at these templates.
  UPDATE public.application_emails SET template_id = NULL
   WHERE template_id = ANY (v_templates);

  -- AI history (anyone's) that referenced these jobs keeps working, unlinked.
  UPDATE public.ai_generations SET job_id = NULL WHERE job_id = ANY (v_jobs);

  DELETE FROM public.job_applications WHERE id = ANY (v_apps);
  DELETE FROM public.jobs WHERE id = ANY (v_jobs);

  -- Default ("seeded") templates are protected by a delete trigger; un-flag first.
  UPDATE public.email_templates SET is_seeded = false WHERE id = ANY (v_templates);
  DELETE FROM public.email_templates WHERE id = ANY (v_templates);

  DELETE FROM public.companies WHERE id = ANY (v_companies);

  -- The profile row (cascades: links, preferences, resumes, Match Score usage),
  -- then the sign-in (cascades: connections, notifications, device tokens,
  -- bug reports, AI entitlements/payments/history, sessions, identities).
  DELETE FROM public.users WHERE id = p_user_id;
  DELETE FROM auth.users   WHERE id = p_user_id;
END;
$function$;

-- Server only: called by the daily job with the server key.
revoke all on function public.delete_user_account(uuid) from public, anon, authenticated;
grant execute on function public.delete_user_account(uuid) to service_role;
