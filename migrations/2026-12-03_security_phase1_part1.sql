-- Security Phase 1, PART 1 of 2 (2026-12-03) — additive. Nothing that works today breaks.
--
-- RUN ORDER:  1) this file  →  2) deploy the web app  →  3) ..._part2.sql
-- Safe to re-run.
--
-- What it does:
--   1. get_public_profile(handle): one public profile with the owner's hidden
--      fields removed. The web profile page uses it (and the app will in Phase 2).
--   2. get_user_connections / get_connection_count: only ever return the CALLER's
--      own data (they used to trust p_user_id, so anyone could read anyone's
--      connections), and connections now respect hidden email/phone/etc.
--      Signatures and result columns are unchanged, so installed apps keep working.
--   3. create_order: prices every item from public.products instead of trusting
--      the prices the app sends. Signature unchanged.
--   4. set_custom_username: runs with owner rights, so Part 2 can stop users from
--      writing custom_username directly (bypassing its format/reserved/taken checks),
--      and fixes the bug that made every successful call fail.


-- 1. Public profile ----------------------------------------------------------

create or replace function public.get_public_profile(handle text)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'id',                  u.id,
    'name',                u.name,
    'title',               u.title,
    'bio',                 u.bio,
    'username',            u.username,
    'custom_username',     u.custom_username,
    'profile_image_url',   u.profile_image_url,
    'cover_image_url',     u.cover_image_url,
    'is_profile_complete', u.is_profile_complete,
    -- Hidden fields come back as null. No preferences row = everything visible.
    'email',                     case when coalesce(p.show_email, true)         then u.email end,
    'phone',                     case when coalesce(p.show_phone, true)         then u.phone end,
    'portfolio_or_website_link', case when coalesce(p.show_portfolio, true)     then u.portfolio_or_website_link end,
    'resume_file_url',           case when coalesce(p.show_resume, true)        then u.resume_file_url end,
    'profile_video_url',         case when coalesce(p.show_profile_video, true) then u.profile_video_url end,
    'profile_video_thumb_url',   case when coalesce(p.show_profile_video, true) then u.profile_video_thumb_url end,
    'social_links', coalesce((
      select jsonb_agg(jsonb_build_object('id', sl.id, 'platform', sl.platform, 'url', sl.url)
                       order by sl.created_at)
      from public.social_links sl
      where sl.user_id = u.id and sl.is_enabled = true
    ), '[]'::jsonb)
  )
  from public.users u
  left join public.user_web_preferences p on p.user_id = u.id
  where (u.username = handle or u.custom_username = handle)
    -- Same visibility as today: complete profiles, plus your own.
    and (u.is_profile_complete = true or u.id = auth.uid())
  order by (u.custom_username = handle) desc nulls last
  limit 1
$$;

revoke all on function public.get_public_profile(text) from public, anon, authenticated;
grant execute on function public.get_public_profile(text) to anon, authenticated, service_role;


-- 2. Connections: caller's own data only, visibility respected ---------------

create or replace function public.get_user_connections(
  p_user_id uuid default null::uuid,          -- kept for app compatibility; IGNORED
  p_limit integer default 20,
  p_offset integer default 0,
  p_search_query text default null::text,
  p_favorites_only boolean default false
)
returns setof get_user_connections_result
language plpgsql
security definer
set search_path = public
as $function$
DECLARE
  v_target_user_id UUID;
  v_total_count BIGINT;
BEGIN
  -- Always the caller. (p_user_id used to be trusted, which let anyone read
  -- anyone's connection list, including those people's contact details.)
  v_target_user_id := auth.uid();
  IF v_target_user_id IS NULL THEN
    RETURN;
  END IF;

  SELECT COUNT(*) INTO v_total_count
  FROM public.connections c
  JOIN public.users u ON c.connected_user_id = u.id
  WHERE c.user_id = v_target_user_id
    AND (p_favorites_only = false OR c.is_favorite = true)
    AND (
      p_search_query IS NULL OR
      u.name ILIKE '%' || p_search_query || '%' OR
      u.username ILIKE '%' || p_search_query || '%' OR
      u.title ILIKE '%' || p_search_query || '%'
    );

  RETURN QUERY
  SELECT
    c.id as connection_id,
    u.id as connected_user_id,
    u.id::TEXT,
    u.name,
    u.username,
    u.custom_username,
    u.title,
    -- Hidden fields come back as null (the app already treats null as empty).
    CASE WHEN COALESCE(p.show_email, true)         THEN u.email END,
    CASE WHEN COALESCE(p.show_phone, true)         THEN u.phone END,
    u.bio,
    CASE WHEN COALESCE(p.show_portfolio, true)     THEN u.portfolio_or_website_link END,
    u.profile_image_url,
    u.cover_image_url,
    CASE WHEN COALESCE(p.show_resume, true)        THEN u.resume_file_url END,
    CASE WHEN COALESCE(p.show_profile_video, true) THEN u.profile_video_url END,
    CASE WHEN COALESCE(p.show_profile_video, true) THEN u.profile_video_thumb_url END,
    COALESCE(
      (
        SELECT jsonb_agg(
          jsonb_build_object(
            'id', sl.id,
            'user_id', sl.user_id,
            'platform', sl.platform,
            'url', sl.url,
            'is_enabled', sl.is_enabled,
            'created_at', sl.created_at
          )
        )
        FROM public.social_links sl
        WHERE sl.user_id = u.id AND sl.is_enabled = true
      ),
      '[]'::jsonb
    ) as social_links,
    u.subscription_tier,
    u.subscription_expiry,
    u.is_profile_complete,
    u.profile_completion_percentage,
    u.created_at,
    u.updated_at,
    c.is_favorite,
    c.first_viewed_at,
    c.last_viewed_at,
    v_total_count as total_count
  FROM public.connections c
  JOIN public.users u ON c.connected_user_id = u.id
  LEFT JOIN public.user_web_preferences p ON p.user_id = u.id
  WHERE c.user_id = v_target_user_id
    AND (p_favorites_only = false OR c.is_favorite = true)
    AND (
      p_search_query IS NULL OR
      u.name ILIKE '%' || p_search_query || '%' OR
      u.username ILIKE '%' || p_search_query || '%' OR
      u.title ILIKE '%' || p_search_query || '%'
    )
  ORDER BY
    c.is_favorite DESC,
    c.last_viewed_at DESC
  LIMIT p_limit
  OFFSET p_offset;
END;
$function$;

create or replace function public.get_connection_count(p_user_id uuid default null::uuid)  -- p_user_id IGNORED
returns json
language plpgsql
security definer
set search_path = public
as $function$
DECLARE
  v_target_user_id UUID := auth.uid();
  v_total_count BIGINT := 0;
  v_favorites_count BIGINT := 0;
BEGIN
  IF v_target_user_id IS NOT NULL THEN
    SELECT COUNT(*) INTO v_total_count
    FROM public.connections
    WHERE user_id = v_target_user_id;

    SELECT COUNT(*) INTO v_favorites_count
    FROM public.connections
    WHERE user_id = v_target_user_id AND is_favorite = true;
  END IF;

  RETURN json_build_object('total', v_total_count, 'favorites', v_favorites_count);
END;
$function$;


-- 3. Orders: server-side prices ----------------------------------------------

create or replace function public.create_order(
  p_delivery_address jsonb,
  p_subtotal integer,                       -- IGNORED: recomputed from products
  p_shipping_cost integer,
  p_customer_notes text default null::text,
  p_order_items jsonb default '[]'::jsonb
)
returns json
language plpgsql
security definer
set search_path = public
as $function$
DECLARE
  v_user_id UUID := auth.uid();
  v_order_id UUID;
  v_order_number TEXT;
  v_item JSONB;
  v_product RECORD;
  v_qty INTEGER;
  v_subtotal INTEGER := 0;
  v_shipping INTEGER := COALESCE(p_shipping_cost, 0);
BEGIN
  IF v_user_id IS NULL THEN
    RETURN json_build_object('success', false, 'error', 'Not authenticated');
  END IF;

  IF p_delivery_address IS NULL THEN
    RETURN json_build_object('success', false, 'error', 'Delivery address is required');
  END IF;

  IF p_order_items IS NULL OR jsonb_typeof(p_order_items) <> 'array' OR jsonb_array_length(p_order_items) = 0 THEN
    RETURN json_build_object('success', false, 'error', 'Your order has no items');
  END IF;

  -- Delivery fee still comes from the app (Fez quote); check it when confirming.
  IF v_shipping < 0 THEN
    RETURN json_build_object('success', false, 'error', 'Invalid delivery fee');
  END IF;

  -- Validate and price every item BEFORE writing anything.
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_order_items)
  LOOP
    SELECT pr.id, pr.price, pr.is_active INTO v_product
    FROM public.products pr
    WHERE pr.id = (v_item->>'product_id')::UUID;

    IF NOT FOUND OR v_product.is_active IS NOT TRUE THEN
      RETURN json_build_object('success', false, 'error', 'A card in your order is no longer available');
    END IF;

    v_qty := (v_item->>'quantity')::INTEGER;
    IF v_qty IS NULL OR v_qty < 1 OR v_qty > 100 THEN
      RETURN json_build_object('success', false, 'error', 'Invalid quantity');
    END IF;

    v_subtotal := v_subtotal + v_product.price * v_qty;
  END LOOP;

  IF v_subtotal <= 0 THEN
    RETURN json_build_object('success', false, 'error', 'Invalid order amount');
  END IF;

  v_order_number := public.generate_order_number();

  INSERT INTO public.orders (
    user_id, order_number, status, subtotal, shipping_cost, total_amount,
    delivery_address, customer_notes
  )
  VALUES (
    v_user_id, v_order_number, 'pending_payment', v_subtotal, v_shipping, v_subtotal + v_shipping,
    p_delivery_address, p_customer_notes
  )
  RETURNING id INTO v_order_id;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_order_items)
  LOOP
    SELECT pr.id, pr.name, pr.price INTO v_product
    FROM public.products pr
    WHERE pr.id = (v_item->>'product_id')::UUID;

    v_qty := (v_item->>'quantity')::INTEGER;

    INSERT INTO public.order_items (
      order_id, product_id, product_name, card_type, card_design,
      unit_price, quantity, total_price, thumbnail_url
    )
    VALUES (
      v_order_id,
      v_product.id,
      v_product.name,                 -- authoritative name snapshot
      v_item->>'card_type',
      v_item->'card_design',
      v_product.price,                -- authoritative price (kobo)
      v_qty,
      v_product.price * v_qty,
      v_item->>'thumbnail_url'
    );
  END LOOP;

  RETURN json_build_object(
    'success', true,
    'order_id', v_order_id,
    'order_number', v_order_number
  );
EXCEPTION
  WHEN OTHERS THEN
    RETURN json_build_object('success', false, 'error', SQLERRM);
END;
$function$;


-- 4. Custom username ----------------------------------------------------------
-- Same function as before, with two changes:
--   a) SECURITY DEFINER (it already checks auth.uid() itself), so Part 2 can stop
--      users writing custom_username directly and skipping these checks;
--   b) bug fix: "RETURNING custom_username" was ambiguous (it is also the name
--      of this function's output column), so every successful call errored with
--      "column reference custom_username is ambiguous". Now "users.custom_username".

create or replace function public.set_custom_username(new_name text)
returns table(success boolean, message text, custom_username text)
language plpgsql
security definer
set search_path to 'public', 'extensions', 'pg_temp'
as $function$
DECLARE
  v text := public._normalize_username(new_name);
  me uuid := auth.uid();
  conflict boolean;
BEGIN
  IF me IS NULL THEN
    RETURN QUERY SELECT false, 'NOT_AUTHENTICATED', NULL::text;
    RETURN;
  END IF;

  -- Validate with same rules used in check_username_available
  IF v !~ '^[a-z0-9._-]{3,30}$' THEN
    RETURN QUERY SELECT false, 'INVALID_FORMAT: use 3–30 chars [a-z0-9._-]', NULL::text;
    RETURN;
  END IF;

  IF v ~ '^[._-]' OR v ~ '[._-]$' THEN
    RETURN QUERY SELECT false, 'INVALID_FORMAT: no leading/trailing punctuation', NULL::text;
    RETURN;
  END IF;

  -- Reserved?
  PERFORM 1 FROM public.reserved_usernames ru WHERE ru.username = v;
  IF FOUND THEN
    RETURN QUERY SELECT false, 'RESERVED', NULL::text;
    RETURN;
  END IF;

  -- In use by someone else?
  SELECT EXISTS (
    SELECT 1 FROM public.users u
    WHERE (u.username = v OR u.custom_username = v)
      AND u.id <> me
  ) INTO conflict;

  IF conflict THEN
    RETURN QUERY SELECT false, 'TAKEN', NULL::text;
    RETURN;
  END IF;

  -- All good → update my row
  UPDATE public.users
     SET custom_username = v
   WHERE id = me
   RETURNING users.custom_username
    INTO custom_username;

  IF custom_username IS NULL THEN
    RETURN QUERY SELECT false, 'UPDATE_FAILED', NULL::text;
  ELSE
    RETURN QUERY SELECT true, 'OK', custom_username;
  END IF;
END;
$function$;
