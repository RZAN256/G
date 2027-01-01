/*
# Replace signed URL helper with edge function based PDF link

1. Changed Functions
- `get_device_pdf_url(p_device_id text, p_request_id uuid)`: no longer calls storage.create_signed_url (not available in this project's storage schema). Instead returns the request's pdf_path so the frontend can request a short-lived download link from the `pdf-download` edge function, which verifies device ownership server-side using the service role key.

2. Security
- Still SECURITY DEFINER, pinned search_path, EXECUTE granted to anon and authenticated only.
- Ownership still enforced: returns NULL unless the request matches device id and is ready with a pdf.
*/

CREATE OR REPLACE FUNCTION public.get_device_pdf_url(p_device_id text, p_request_id uuid)
RETURNS text
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT pdf_path
  FROM public.summary_requests
  WHERE id = p_request_id
    AND device_id = p_device_id
    AND status = 'ready'
    AND pdf_path IS NOT NULL;
$$;

GRANT EXECUTE ON FUNCTION public.get_device_pdf_url(text, uuid) TO anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.get_device_pdf_url(text, uuid) FROM PUBLIC;
