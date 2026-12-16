CREATE OR REPLACE FUNCTION public.get_leaderboard(_country text DEFAULT NULL::text)
RETURNS TABLE(user_id uuid, is_public boolean, full_name text, high_school text, city text, grade_level text, target_major text, target_countries text[], gpa_unweighted numeric, sat_score integer, act_score integer, unt_score integer, nuet_score integer, holistic_score integer, summary text, countries jsonb, strengths jsonb, evaluated_at timestamp with time zone)
LANGUAGE sql STABLE SECURITY INVOKER
SET search_path TO 'public'
AS $function$
  SELECT NULL::uuid, NULL::boolean, NULL::text, NULL::text, NULL::text,
    NULL::text, NULL::text, NULL::text[], NULL::numeric, NULL::integer,
    NULL::integer, NULL::integer, NULL::integer, NULL::integer,
    NULL::text, NULL::jsonb, NULL::jsonb, NULL::timestamptz
  WHERE false;
$function$;
COMMENT ON FUNCTION public.get_leaderboard(text) IS 'DEPRECATED: leaderboard disabled; compatibility endpoint always returns an empty set without reading user data.';