import { createClient } from 'npm:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey, x-device-id',
};

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const { request_id, device_id } = await req.json();

    if (
      typeof request_id !== 'string' ||
      typeof device_id !== 'string' ||
      device_id.length < 8 ||
      device_id.length > 128
    ) {
      return new Response(JSON.stringify({ error: 'bad request' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    // Ownership check happens inside this SECURITY DEFINER function:
    // it returns the pdf path only when the device id matches a ready request.
    const { data, error } = await supabase.rpc('get_device_pdf_url', {
      p_device_id: device_id,
      p_request_id: request_id,
    });

    if (error || !data || typeof data !== 'string') {
      return new Response(JSON.stringify({ error: 'not found' }), {
        status: 404,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const signRes = await fetch(
      `${Deno.env.get('SUPABASE_URL')}/storage/v1/object/sign/request-pdfs/${data}`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ expiresIn: 300, download: true }),
      }
    );

    if (!signRes.ok) {
      return new Response(JSON.stringify({ error: 'sign failed' }), {
        status: 502,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const signData = await signRes.json();
    // Storage returns a flat { signedURL } shape
    const signedPath: string | undefined = typeof signData?.signedURL === 'string' ? signData.signedURL : undefined;

    if (!signedPath) {
      return new Response(JSON.stringify({ error: 'sign failed' }), {
        status: 502,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    return new Response(
      JSON.stringify({
        url: `${Deno.env.get('SUPABASE_URL')}/storage/v1${signedPath}`,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch {
    return new Response(JSON.stringify({ error: 'server error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
