-- ============================================================================
-- Domain move: segwae.com -> getsegwae.com  (2026-11-25)
--
-- Rewrites stored URLs in every text / varchar / json / jsonb / text[] / varchar[]
-- column of the public schema:
--   https://images.segwae.com/...   -> https://images.getsegwae.com/...   (R2 uploads:
--                                       avatars, company logos, product + blog images)
--   https://segwae.com/... and
--   https://www.segwae.com/...      -> https://getsegwae.com/...           (links in blog
--                                       content, profile links, etc.)
--
-- NOT touched: email addresses (...@segwae.com), anything outside the public schema
-- (auth.users, storage.*). Only matches "://" + host, so it can never match
-- getsegwae.com: safe to re-run.
--
-- HOW TO RUN (Supabase SQL editor):
--   1. Run as-is (dry_run = true). Nothing changes; the result lists every
--      table/column that would be rewritten and how many rows.
--   2. If the list looks right, change dry_run to false and run again.
--   The whole DO block is one transaction: if any row fails (e.g. a varchar(n)
--   column too short for the 3 extra characters), nothing is changed.
-- ============================================================================

CREATE TEMP TABLE IF NOT EXISTS _domain_move_report (tbl text, col text, col_type text, rows_matched bigint);
TRUNCATE _domain_move_report;

DO $$
DECLARE
  dry_run CONSTANT boolean := true;   -- <- set to false to apply

  pattern CONSTANT text := '://(images\.)?(?:www\.)?segwae\.com\M';
  replacement CONSTANT text := '://\1getsegwae.com';

  r record;
  n bigint;
BEGIN
  FOR r IN
    SELECT c.relname AS tbl,
           a.attname AS col,
           format_type(a.atttypid, NULL) AS typ   -- no typmod: an over-length varchar errors instead of silently truncating
    FROM pg_attribute a
    JOIN pg_class c      ON c.oid = a.attrelid
    JOIN pg_namespace ns ON ns.oid = c.relnamespace
    WHERE ns.nspname = 'public'
      AND c.relkind = 'r'
      AND a.attnum > 0
      AND NOT a.attisdropped
      AND a.attgenerated = ''
      AND a.atttypid IN ('text'::regtype, 'varchar'::regtype, 'json'::regtype, 'jsonb'::regtype,
                         'text[]'::regtype, 'varchar[]'::regtype)
    ORDER BY c.relname, a.attnum
  LOOP
    EXECUTE format('SELECT count(*) FROM public.%I WHERE %I::text ~* %L', r.tbl, r.col, pattern)
      INTO n;

    IF n > 0 THEN
      INSERT INTO _domain_move_report VALUES (r.tbl, r.col, r.typ, n);

      IF NOT dry_run THEN
        EXECUTE format(
          'UPDATE public.%I SET %I = (regexp_replace(%I::text, %L, %L, %L))::%s WHERE %I::text ~* %L',
          r.tbl, r.col, r.col, pattern, replacement, 'gi', r.typ, r.col, pattern
        );
      END IF;
    END IF;
  END LOOP;
END $$;

SELECT tbl AS "table", col AS "column", col_type, rows_matched
FROM _domain_move_report
ORDER BY tbl, col;
