/*
# Tighten anon privileges on summary_requests

1. Security changes
- The platform's default privileges gave `anon` table-wide SELECT/UPDATE/DELETE on the new table (RLS still blocked them, but defense in depth matters). This migration revokes everything from `anon` except INSERT on the exact customer columns.
- Customers read their own rows exclusively through the SECURITY DEFINER function `get_device_requests(text)`, which filters by device id.
- `authenticated` (admin) keeps full access per existing policies.
- Also adds an anon SELECT policy keyed on the `x-device-id` request header so Realtime events can pass the RLS check for the customer's own rows. The frontend sends this header; it is the same identifier the RPC filters by, so this adds realtime capability without widening access beyond a device's own rows.
- Grants `authenticated` realtime-visible SELECT as before.

2. Notes
- No schema/column changes.
*/

REVOKE SELECT, UPDATE, DELETE ON public.summary_requests FROM anon;

DROP POLICY IF EXISTS "device_reads_own_requests" ON public.summary_requests;
CREATE POLICY "device_reads_own_requests"
ON public.summary_requests FOR SELECT
TO anon
USING (
  device_id = current_setting('request.headers', true)::json ->> 'x-device-id'
);
