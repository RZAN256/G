/*
# Grant anon SELECT for realtime and self-device reads

1. Security changes
- Grant SELECT on summary_requests to anon. This is required for two things:
  a) Supabase Realtime (postgres_changes) delivers events only when the role holds SELECT; RLS still restricts every row to the caller's own device id via the "device_reads_own_requests" policy.
  b) The customer insert returning rows and any direct read still pass RLS: without a matching x-device-id header, zero rows are returned.
- No other changes; admin access unchanged.
*/

GRANT SELECT ON public.summary_requests TO anon;
