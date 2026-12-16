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

interface OrderRow {
  id: string;
  order_number: string;
  status: string;
  customer_first_name: string;
  customer_last_name: string;
  customer_email: string;
  shipping_street: string;
  shipping_plz: string;
  shipping_city: string;
  subtotal_cents: number;
  shipping_cents: number;
  discount_cents: number;
  tax_cents: number;
  total_cents: number;
  email_token: string | null;
}

const eur = (cents: number) =>
  new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(cents / 100);

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 200, headers: corsHeaders });

  try {
    const authHeader = req.headers.get('Authorization') ?? '';
    if (!authHeader.startsWith('Bearer ')) return json({ error: 'unauthorized' }, 401);

    const { order_id, kind } = await req.json();
    if (!order_id || !['finalization', 'confirmation'].includes(kind)) {
      return json({ error: 'bad_request' }, 400);
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
      { auth: { persistSession: false } }
    );

    const { data: order, error: orderError } = await supabase
      .from('orders')
      .select('*')
      .eq('id', order_id)
      .maybeSingle<OrderRow>();
    if (orderError || !order) return json({ error: 'order_not_found' }, 404);

    const { data: items } = await supabase
      .from('order_items')
      .select('product_name_snapshot,variant_label,quantity,unit_price_cents,line_total_cents')
      .eq('order_id', order_id);

    const { data: settingsRows } = await supabase
      .from('store_settings')
      .select('key,value');
    const settings = new Map<string, unknown>(
      (settingsRows ?? []).map((r) => [r.key, r.value])
    );
    const contact = (settings.get('contact') ?? {}) as Record<string, string>;

    const siteUrl = Deno.env.get('SITE_URL') ?? 'http://localhost:5173';
    const resendKey = Deno.env.get('RESEND_API_KEY') ?? '';
    const from = Deno.env.get('EMAIL_FROM') ?? 'Bois de chauffage <onboarding@resend.dev>';

    type QueuedMail = { to: string; subject: string; html: string; kind: string };
    const mails: QueuedMail[] = [];

    if (kind === 'finalization') {
      // Fresh single-use token for every finalization mail
      const { data: rotated, error: rotateError } = await supabase.rpc('rotate_order_email_token', {
        p_order_id: order_id,
      });
      if (rotateError || !rotated) return json({ error: 'token_rotation_failed' }, 500);
      const token = (Array.isArray(rotated) ? rotated[0] : rotated)?.token as string;
      const link = `${siteUrl}/bestellung/bestaetigen?token=${encodeURIComponent(token)}`;

      const rowsHtml = (items ?? [])
        .map(
          (it) =>
            `<tr><td style="padding:6px 0">${it.quantity} × ${it.product_name_snapshot}${it.variant_label ? ` (${it.variant_label})` : ''}</td><td style="padding:6px 0;text-align:right">${eur(it.line_total_cents)}</td></tr>`
        )
        .join('');

      const html = `<!doctype html><html lang="fr"><body style="font-family:Arial,sans-serif;color:#222;max-width:600px;margin:0 auto">
<h2 style="color:#1F3D2B">Votre commande ${order.order_number}</h2>
<p>Bonjour ${order.customer_first_name} ${order.customer_last_name},</p>
<p>veuillez confirmer votre commande en cliquant sur le bouton ci-dessous. Ce n'est qu'alors que votre commande deviendra ferme et que le stock sera réservé pour vous.</p>
<p style="margin:24px 0"><a href="${link}" style="background:#1F3D2B;color:#ffffff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:bold">Confirmer ma commande</a></p>
<p style="font-size:13px;color:#666">Le lien est valable 48 heures et ne fonctionne qu'une seule fois.<br>Si le bouton ne fonctionne pas, copiez ce lien dans votre navigateur :<br>${link}</p>
<h3 style="color:#1F3D2B;border-bottom:1px solid #E8DEC9;padding-bottom:6px">Récapitulatif de la commande</h3>
<table style="width:100%;border-collapse:collapse;font-size:14px">${rowsHtml}
<tr><td style="padding:6px 0;border-top:1px solid #E8DEC9">Sous-total</td><td style="padding:6px 0;border-top:1px solid #E8DEC9;text-align:right">${eur(order.subtotal_cents)}</td></tr>
${order.discount_cents > 0 ? `<tr><td style="padding:6px 0">Remise</td><td style="padding:6px 0;text-align:right">−${eur(order.discount_cents)}</td></tr>` : ''}
<tr><td style="padding:6px 0">Livraison</td><td style="padding:6px 0;text-align:right">${eur(order.shipping_cents)}</td></tr>
<tr><td style="padding:6px 0;font-weight:bold">Total (TVA incluse)</td><td style="padding:6px 0;text-align:right;font-weight:bold">${eur(order.total_cents)}</td></tr>
</table>
<p style="font-size:13px;color:#666">Adresse de livraison : ${order.shipping_street}, ${order.shipping_plz} ${order.shipping_city}</p>
<p style="font-size:13px;color:#666">Votre bois. Votre chaleur. Directement chez vous. – Bois de chauffage</p>
</body></html>`;

      mails.push({
        to: order.customer_email,
        subject: `Veuillez confirmer votre commande ${order.order_number}`,
        html,
        kind: 'finalization',
      });

      // Admin notification
      if (contact.email) {
        mails.push({
          to: contact.email,
          subject: `Nouvelle commande ${order.order_number} (e-mail de finalisation envoyé)`,
          html: `<p>Nouvelle commande ${order.order_number} de ${order.customer_first_name} ${order.customer_last_name} (${order.customer_email}).</p><p>Total : ${eur(order.total_cents)}</p><p>L'e-mail de finalisation a été envoyé au client.</p>`,
          kind: 'admin_notification',
        });
      }
    } else {
      // confirmation: order is binding now
      if (contact.email) {
        mails.push({
          to: contact.email,
          subject: `Commande ${order.order_number} confirmée`,
          html: `<p>La commande ${order.order_number} de ${order.customer_first_name} ${order.customer_last_name} vient d'être confirmée par le client.</p><p>Total : ${eur(order.total_cents)}</p><p>Merci de vérifier le stock et de préparer la livraison.</p>`,
          kind: 'admin_notification',
        });
      }

      // Customer confirmation copy (if Resend configured, else skipped quietly)
      mails.push({
        to: order.customer_email,
        subject: `Confirmation de votre commande ${order.order_number}`,
        html: `<p>Bonjour ${order.customer_first_name},</p><p>merci ! Votre commande <strong>${order.order_number}</strong> d'un montant de <strong>${eur(order.total_cents)}</strong> est confirmée et en cours de préparation.</p><p>Votre bois. Votre chaleur. Directement chez vous. – Bois de chauffage</p>`,
        kind: 'confirmation',
      });
    }

    const results: Array<{ to: string; kind: string; status: string; error?: string }> = [];
    for (const mail of mails) {
      if (!resendKey) {
        const { error: qError } = await supabase.from('email_outbox').insert({
          to_email: mail.to,
          subject: mail.subject,
          html: mail.html,
          kind: mail.kind,
          status: 'pending',
        });
        results.push({ to: mail.to, kind: mail.kind, status: qError ? 'queue_failed' : 'skipped' });
        continue;
      }
      try {
        const resendRes = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${resendKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ from, to: [mail.to], subject: mail.subject, html: mail.html }),
        });
        if (!resendRes.ok) {
          const errText = await resendRes.text();
          await supabase.from('email_outbox').insert({
            to_email: mail.to,
            subject: mail.subject,
            html: mail.html,
            kind: mail.kind,
            status: 'failed',
          });
          results.push({ to: mail.to, kind: mail.kind, status: 'send_failed', error: errText.slice(0, 200) });
        } else {
          await supabase.from('email_outbox').insert({
            to_email: mail.to,
            subject: mail.subject,
            html: mail.html,
            kind: mail.kind,
            status: 'sent',
          });
          results.push({ to: mail.to, kind: mail.kind, status: 'sent' });
        }
      } catch (sendErr) {
        await supabase.from('email_outbox').insert({
          to_email: mail.to,
          subject: mail.subject,
          html: mail.html,
          kind: mail.kind,
          status: 'failed',
        });
        results.push({
          to: mail.to,
          kind: mail.kind,
          status: 'send_failed',
          error: sendErr instanceof Error ? sendErr.message.slice(0, 200) : 'unknown',
        });
      }
    }

    return json({ ok: true, results });
  } catch (err) {
    return json(
      { error: 'internal', message: err instanceof Error ? err.message.slice(0, 300) : 'unknown' },
      500
    );
  }
});
