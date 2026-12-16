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

// Simple in-memory rate limit per instance: max 5 requests / 10 min / IP
const hits = new Map<string, number[]>();
function rateLimited(ip: string): boolean {
  const now = Date.now();
  const windowMs = 10 * 60 * 1000;
  const list = (hits.get(ip) ?? []).filter((t) => now - t < windowMs);
  if (list.length >= 5) return true;
  list.push(now);
  hits.set(ip, list);
  return false;
}

const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function optInHtml(link: string): string {
  return `<!doctype html><html lang="fr"><body style="font-family:Arial,sans-serif;color:#222;max-width:600px;margin:0 auto">
<h2 style="color:#1F3D2B">Presque fini : veuillez confirmer votre inscription à la newsletter</h2>
<p>Bonjour,</p>
<p>veuillez confirmer votre inscription à la newsletter de Bois de chauffage. Après confirmation, vous recevrez votre code de réduction personnel de 10&nbsp;% pour votre première commande.</p>
<p style="margin:24px 0"><a href="${link}" style="background:#1F3D2B;color:#ffffff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:bold">Confirmer mon inscription</a></p>
<p style="font-size:13px;color:#666">Si vous ne vous êtes pas inscrit, vous pouvez simplement ignorer cet e-mail.</p>
<p style="font-size:13px;color:#666">Votre bois. Votre chaleur. Directement chez vous. – Bois de chauffage</p>
</body></html>`;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 200, headers: corsHeaders });

  try {
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== 'object') return json({ error: 'bad_request' }, 400);

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
      { auth: { persistSession: false } }
    );

    const authHeader = req.headers.get('Authorization') ?? '';
    const isAdmin = authHeader.startsWith('Bearer ') && !authHeader.includes('anonymous');

    // Campaign send (admin only, called from the admin panel)
    if ('campaign' in body) {
      if (!isAdmin) return json({ error: 'unauthorized' }, 401);
      const { subject, body: campaignBody } = body.campaign as Record<string, string>;
      if (!subject?.trim() || !campaignBody?.trim()) return json({ error: 'bad_request' }, 400);

      const { data: subs } = await supabase
        .from('newsletter_subscribers')
        .select('email')
        .eq('double_opt_in_status', 'confirmed');
      const recipients = (subs ?? []).map((s) => s.email);
      if (recipients.length === 0) return json({ ok: true, queued: 0 });

      const resendKey = Deno.env.get('RESEND_API_KEY') ?? '';
      const from = Deno.env.get('EMAIL_FROM') ?? 'Bois de chauffage <onboarding@resend.dev>';
      const html = `<!doctype html><html lang="fr"><body style="font-family:Arial,sans-serif;color:#222;max-width:600px;margin:0 auto">
<h2 style="color:#1F3D2B">Bois de chauffage</h2>
${campaignBody.split('\n').map((l) => `<p>${l.replace(/</g, '&lt;')}</p>`).join('')}
<p style="font-size:13px;color:#666">Vous recevez cet e-mail car vous êtes inscrit à notre newsletter.</p>
</body></html>`;

      let queued = 0;
      for (const to of recipients) {
        if (resendKey) {
          try {
            const r = await fetch('https://api.resend.com/emails', {
              method: 'POST',
              headers: { Authorization: `Bearer ${resendKey}`, 'Content-Type': 'application/json' },
              body: JSON.stringify({ from, to: [to], subject, html }),
            });
            await supabase.from('email_outbox').insert({
              to_email: to, subject, html, kind: 'campaign',
              status: r.ok ? 'sent' : 'failed',
            });
            if (r.ok) queued += 1;
          } catch {
            await supabase.from('email_outbox').insert({ to_email: to, subject, html, kind: 'campaign', status: 'failed' });
          }
        } else {
          await supabase.from('email_outbox').insert({ to_email: to, subject, html, kind: 'campaign', status: 'pending' });
          queued += 1;
        }
      }
      return json({ ok: true, queued });
    }

    // Public double opt-in subscribe
    const { email, consent, ip } = body as { email?: string; consent?: boolean; ip?: string | null };
    if (!email || !emailRe.test(email)) return json({ error: 'invalid_email' }, 400);
    if (!consent) return json({ error: 'consent_required' }, 400);

    const clientIp = ip || req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || null;
    if (clientIp && rateLimited(clientIp)) return json({ error: 'rate_limited' }, 429);

    const { data: created, error: subError } = await supabase.rpc('newsletter_subscribe', {
      p_email: email.trim().toLowerCase(),
      p_consent: true,
      p_ip: clientIp,
    });
    if (subError) {
      const msg = subError.message;
      if (msg.includes('rate_limited')) return json({ error: 'rate_limited' }, 429);
      if (msg.includes('already_subscribed')) return json({ ok: true, status: 'already_subscribed' });
      return json({ error: 'subscribe_failed' }, 500);
    }
    const rawToken = (Array.isArray(created) ? created[0] : created)?.token as string | undefined;

    // Always confirm: ok (pending) or already_subscribed
    const optInLink = rawToken
      ? `${Deno.env.get('SITE_URL') ?? 'http://localhost:5173'}/rabattcode?token=${encodeURIComponent(rawToken)}`
      : null;

    if (rawToken) {
      const resendKey = Deno.env.get('RESEND_API_KEY') ?? '';
      const from = Deno.env.get('EMAIL_FROM') ?? 'Bois de chauffage <onboarding@resend.dev>';
      const html = optInHtml(optInLink ?? '');
      if (resendKey) {
        try {
          const r = await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: { Authorization: `Bearer ${resendKey}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({ from, to: [email.trim().toLowerCase()], subject: 'Veuillez confirmer votre inscription à la newsletter', html }),
          });
          await supabase.from('email_outbox').insert({
            to_email: email.trim().toLowerCase(), subject: 'Veuillez confirmer votre inscription à la newsletter',
            html, kind: 'newsletter_optin', status: r.ok ? 'sent' : 'failed',
          });
        } catch {
          await supabase.from('email_outbox').insert({
            to_email: email.trim().toLowerCase(), subject: 'Veuillez confirmer votre inscription à la newsletter',
            html, kind: 'newsletter_optin', status: 'failed',
          });
        }
      } else {
        await supabase.from('email_outbox').insert({
          to_email: email.trim().toLowerCase(), subject: 'Veuillez confirmer votre inscription à la newsletter',
          html, kind: 'newsletter_optin', status: 'pending',
        });
      }
    }

    return json({ ok: true, status: rawToken ? 'pending' : 'already_subscribed' });
  } catch (err) {
    return json(
      { error: 'internal', message: err instanceof Error ? err.message.slice(0, 300) : 'unknown' },
      500
    );
  }
});
