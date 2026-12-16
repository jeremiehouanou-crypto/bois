import { createClient } from 'npm:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 200, headers: corsHeaders });

  try {
    const { name, email, message } = await req.json().catch(() => ({}));
    if (
      typeof name !== 'string' || name.trim().length < 2 ||
      typeof email !== 'string' || !emailRe.test(email) ||
      typeof message !== 'string' || message.trim().length < 10
    ) {
      return json({ error: 'invalid_input' }, 400);
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
      { auth: { persistSession: false } }
    );

    const { data: settingsRows } = await supabase
      .from('store_settings')
      .select('key,value')
      .eq('key', 'contact')
      .maybeSingle();
    const contact = ((settingsRows?.value ?? {}) as Record<string, string>).email;
    if (!contact) return json({ error: 'no_recipient' }, 500);

    const from = Deno.env.get('EMAIL_FROM') ?? 'Bois de chauffage <onboarding@resend.dev>';
    const subject = `Demande de contact de ${name.trim()}`;
    const safeName = name.replace(/</g, '&lt;');
    const safeMsg = message.replace(/</g, '&lt;').replace(/\n/g, '<br>');
    const html = `<p><strong>${safeName}</strong> (${email}) a écrit :</p><p>${safeMsg}</p>`;

    const resendKey = Deno.env.get('RESEND_API_KEY') ?? '';
    if (resendKey) {
      try {
        const r = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: { Authorization: `Bearer ${resendKey}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ from, to: [contact], reply_to: email, subject, html }),
        });
        await supabase.from('email_outbox').insert({
          to_email: contact, subject, html, kind: 'contact',
          status: r.ok ? 'sent' : 'failed',
        });
        if (!r.ok) return json({ error: 'send_failed' }, 502);
      } catch {
        await supabase.from('email_outbox').insert({ to_email: contact, subject, html, kind: 'contact', status: 'failed' });
        return json({ error: 'send_failed' }, 502);
      }
    } else {
      await supabase.from('email_outbox').insert({
        to_email: contact, subject, html, kind: 'contact', status: 'pending',
      });
    }

    return json({ ok: true });
  } catch (err) {
    return json(
      { error: 'internal', message: err instanceof Error ? err.message.slice(0, 300) : 'unknown' },
      500
    );
  }
});
