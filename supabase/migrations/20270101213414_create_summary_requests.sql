/*
# Create summary_requests table for Mida Educational app

1. New Tables
- `summary_requests`
  - `id` (uuid, primary key, auto-generated)
  - `device_id` (text, not null) - random anonymous ID stored in the visitor's browser localStorage; used to show each customer only their own requests
  - `customer_name` (text, not null) - customer name
  - `book_name` (text, not null) - name of the book or material to summarize
  - `summary_details` (text, not null) - description of the requested summary
  - `image_data` (text, not null) - customer's uploaded image stored as a base64 data URL (already resized in the browser)
  - `notes` (text, nullable) - optional notes
  - `status` (text, not null, default 'pending') - either 'pending' (in queue) or 'ready'
  - `pdf_path` (text, nullable) - storage path of the admin-uploaded PDF file
  - `pdf_name` (text, nullable) - original PDF file name shown to the customer
  - `created_at` (timestamptz, default now())

2. Security
- Enable RLS on `summary_requests`.
- Customers have no account: they act as `anon`. They may only INSERT new requests (column-scoped grant, validated lengths). They have NO direct SELECT on the table.
- Customers read their own requests only through a SECURITY DEFINER function `get_device_requests(p_device_id text)` that filters by device id.
- Admin signs in with Supabase Auth (email/password) as `authenticated` and gets full SELECT, UPDATE of status/pdf fields, and DELETE.
- `service_role` gets table-wide privileges for server-side use.

3. Grants
- GRANT INSERT (customer columns only) ON summary_requests TO anon.
- GRANT SELECT, UPDATE (status, pdf_path, pdf_name), DELETE, INSERT ON summary_requests TO authenticated.
- GRANT ALL ON summary_requests TO service_role.
*/

CREATE TABLE IF NOT EXISTS public.summary_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  device_id text NOT NULL,
  customer_name text NOT NULL,
  book_name text NOT NULL,
  summary_details text NOT NULL,
  image_data text NOT NULL,
  notes text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'ready')),
  pdf_path text,
  pdf_name text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_summary_requests_device_id ON public.summary_requests (device_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_summary_requests_status ON public.summary_requests (status, created_at DESC);

ALTER TABLE public.summary_requests ENABLE ROW LEVEL SECURITY;

-- Admin (signed in with Supabase email/password) manages all requests
DROP POLICY IF EXISTS "admin_select_all_requests" ON public.summary_requests;
CREATE POLICY "admin_select_all_requests"
ON public.summary_requests FOR SELECT
TO authenticated
USING (true);

DROP POLICY IF EXISTS "anyone_create_request" ON public.summary_requests;
CREATE POLICY "anyone_create_request"
ON public.summary_requests FOR INSERT
TO anon, authenticated
WITH CHECK (
  device_id IS NOT NULL
  AND length(device_id) BETWEEN 8 AND 128
  AND length(customer_name) BETWEEN 1 AND 200
  AND length(book_name) BETWEEN 1 AND 300
  AND length(summary_details) BETWEEN 1 AND 10000
  AND (notes IS NULL OR length(notes) <= 2000)
  AND length(image_data) <= 1400000
  AND status = 'pending'
  AND pdf_path IS NULL
  AND pdf_name IS NULL
);

DROP POLICY IF EXISTS "admin_update_request_status" ON public.summary_requests;
CREATE POLICY "admin_update_request_status"
ON public.summary_requests FOR UPDATE
TO authenticated
USING (true)
WITH CHECK (true);

DROP POLICY IF EXISTS "admin_delete_request" ON public.summary_requests;
CREATE POLICY "admin_delete_request"
ON public.summary_requests FOR DELETE
TO authenticated
USING (true);

-- Column-scoped grants: customers (anon) can only insert the fields they submit
GRANT INSERT (device_id, customer_name, book_name, summary_details, image_data, notes) ON public.summary_requests TO anon;
-- Admin (authenticated) reads everything and updates the fulfillment fields
GRANT SELECT ON public.summary_requests TO authenticated;
GRANT UPDATE (status, pdf_path, pdf_name) ON public.summary_requests TO authenticated;
GRANT DELETE ON public.summary_requests TO authenticated;
GRANT INSERT ON public.summary_requests TO authenticated;
GRANT ALL ON public.summary_requests TO service_role;
