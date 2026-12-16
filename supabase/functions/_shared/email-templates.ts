// Shared email templates for Bois de chauffage (used by all edge functions).

const BRAND = {
  name: 'Bois de chauffage',
  forest: '#1F3D2B',
  beige: '#E8DEC9',
  cream: '#FAF7F2',
  ink: '#222222',
  wood: '#6B4A2E',
};

export function wrapEmail(title: string, bodyHtml: string): string {
  return `<!DOCTYPE html>
<html lang="fr">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:${BRAND.cream};font-family:Arial,Helvetica,sans-serif;color:${BRAND.ink};">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${BRAND.cream};padding:24px 0;">
    <tr><td align="center">
      <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#ffffff;border-radius:8px;overflow:hidden;">
        <tr>
          <td style="background:${BRAND.forest};padding:24px 32px;">
            <span style="font-size:20px;font-weight:bold;color:#ffffff;letter-spacing:1px;">Bois de chauffage</span>
          </td>
        </tr>
        <tr>
          <td style="padding:32px;">
            <h1 style="margin:0 0 16px;font-size:22px;color:${BRAND.forest};">${title}</h1>
            ${bodyHtml}
          </td>
        </tr>
        <tr>
          <td style="background:${BRAND.cream};padding:16px 32px;text-align:center;font-size:11px;color:#6b6b6b;">
            Votre bois. Votre chaleur. Directement chez vous.<br>
            Cet e-mail a été envoyé automatiquement.
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

export function p(text: string): string {
  return `<p style="margin:0 0 16px;font-size:14px;line-height:1.5;">${text}</p>`;
}

export function button(url: string, label: string): string {
  return `<p style="margin:24px 0;"><a href="${url}" style="display:inline-block;background:${BRAND.forest};color:#ffffff;padding:14px 28px;border-radius:8px;text-decoration:none;font-weight:bold;font-size:15px;">${label}</a></p>`;
}

export function formatCents(cents: number): string {
  return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(cents / 100);
}

export function orderSummaryTable(items: {
  name: string;
  variant: string | null;
  quantity: number;
  line_total_cents: number;
}[], totals: {
  subtotal_cents: number;
  discount_cents: number;
  shipping_cents: number;
  total_cents: number;
}): string {
  const rows = items
    .map(
      (i) => `<tr>
        <td style="padding:8px 0;border-bottom:1px solid #eee;font-size:14px;">${i.quantity} × ${i.name}${i.variant ? ` (${i.variant})` : ''}</td>
        <td style="padding:8px 0;border-bottom:1px solid #eee;font-size:14px;text-align:right;white-space:nowrap;">${formatCents(i.line_total_cents)}</td>
      </tr>`
    )
    .join('');
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:16px 0;">${rows}
    ${totals.discount_cents > 0 ? `<tr><td style="padding:8px 0;font-size:14px;color:#2E7D46;">Remise</td><td style="padding:8px 0;font-size:14px;text-align:right;color:#2E7D46;">−${formatCents(totals.discount_cents)}</td></tr>` : ''}
    <tr><td style="padding:8px 0;font-size:14px;">Livraison</td><td style="padding:8px 0;font-size:14px;text-align:right;">${formatCents(totals.shipping_cents)}</td></tr>
    <tr><td style="padding:12px 0 0;font-size:16px;font-weight:bold;">Total</td><td style="padding:12px 0 0;font-size:16px;font-weight:bold;text-align:right;">${formatCents(totals.total_cents)}</td></tr>
  </table>`;
}
