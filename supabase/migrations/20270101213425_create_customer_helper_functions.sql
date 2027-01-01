/*
# Customer helper functions for Mida Educational app

1. New Functions
- `get_device_requests(p_device_id text)` RETURNS TABLE: returns ONLY the requests whose device_id matches, ordered newest first. SECURITY DEFINER so customers (anon) can read their own rows despite having no SELECT grant on the table. Returns the pdf name for display.
- `get_device_pdf_url(p_device_id text, p_request_id uuid)` RETURNS text: validates the request belongs to the given device AND is ready, then generates a short-lived (5 minutes) signed URL for the private PDF in the `request-pdfs` storage bucket. Returns NULL when the request is not ready or not owned by the device.

2. Security
- Both functions are SECURITY DEFINER with a pinned search_path.
- EXECUTE granted to anon and authenticated (customers need them), revoked from PUBLIC.

3. Notes
- The storage bucket must be created as private; signed URLs are the only way customers get the file.
*/

CREATE OR REPLACE FUNCTION public.get_device_requests(p_device_id text)
RETURNS TABLE (
  id uuid,
  customer_name text,
  book_name text,
  status text,
  pdf_name text,
  created_at timestamptz
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT id, customer_name, book_name, status, pdf_name, created_at
  FROM public.summary_requests
  WHERE device_id = p_device_id
  ORDER BY created_at DESC;
$$;

CREATE OR REPLACE FUNCTION public.get_device_pdf_url(p_device_id text, p_request_id uuid)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_path text;
  v_url text;
BEGIN
  SELECT pdf_path INTO v_path
  FROM public.summary_requests
  WHERE id = p_request_id AND device_id = p_device_id AND status = 'ready' AND pdf_path IS NOT NULL;

  IF v_path IS NULL THEN
    RETURN NULL;
  END IF;

  SELECT signed_url INTO v_url
  FROM storage.create_signed_url(v_path, 300, ARRAY[('download'::text, 'true'::text)]::storage.file_path[]);

  RETURN v_url;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.get_device_requests(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_device_requests(text) TO anon, authenticated;

REVOKE EXECUTE ON FUNCTION public.get_device_pdf_url(text, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_device_pdf_url(text, uuid) TO anon, authenticated;
