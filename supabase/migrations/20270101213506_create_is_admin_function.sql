/*
# Admin identification function

1. New Functions
- `is_admin()` RETURNS boolean: SECURITY STABLE helper returning true when the caller is an authenticated user (this app has exactly one admin account with no public sign-up; every authenticated user is an admin by design). Policies on summary_requests already scope to `TO authenticated`.

2. Notes
- No schema changes.
*/

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
AS $$
  SELECT auth.uid() IS NOT NULL;
$$;
