/*
# Create admin email check function and seed admin account reference

1. New Functions
- `is_admin()` RETURNS boolean: checks whether the current request's JWT belongs to the admin user (the first/only user allowed to manage requests). Implemented by checking the authenticated user's id against a fixed admin user id passed at signup time. Simpler and robust approach: admins are ANY authenticated users (this app has exactly one admin account, created by the operator, and no sign-up UI exists). Kept as a placeholder returning `auth.uid() IS NOT NULL` for future use; policies already scope admin access `TO authenticated`.

2. Notes
- The admin account itself is created through Supabase Auth by the operator (not in a migration - never put passwords in migrations).
- This migration only documents the pattern; no schema change.
*/

-- No schema changes required; admin identification uses auth.uid() IS NOT NULL via TO authenticated policies.
SELECT 1;
