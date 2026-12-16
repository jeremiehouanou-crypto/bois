import { useEffect, useMemo, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { ORDER_STATUS_LABELS, type OrderStatus } from '@/types';
import { formatPrice } from '@/lib/utils';
import { ChevronDown, Download, RefreshCw, Loader2, Search } from 'lucide-react';

const STATUSES: string[] = ['awaiting_email_confirmation', 'paid', 'processing', 'shipped', 'in_delivery', 'delivered', 'cancelled'];

interface AdminOrder {
  id: string;
  order_number: string;
  status: string;
  customer_first_name: string;
  customer_last_name: string;
  customer_email: string;
  customer_phone: string | null;
  shipping_street: string;
  shipping_plz: string;
  shipping_city: string;
  shipping_instructions: string | null;
  subtotal_cents: number;
  shipping_cents: number;
  discount_cents: number;
  tax_cents: number;
  total_cents: number;
  created_at: string;
  order_items: Array<{
    id: string;
    product_name_snapshot: string;
    variant_label: string | null;
    unit_price_cents: number;
    quantity: number;
    line_total_cents: number;
  }>;
}

export function AdminOrdersPage() {
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>('toutes');
  const [query, setQuery] = useState('');
  const [expanded, setExpanded] = useState<string | null>(null);
  const [busyOrder, setBusyOrder] = useState<string | null>(null);
  const [flash, setFlash] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    const { data } = await supabase
      .from('orders')
      .select('*, order_items(*)')
      .order('created_at', { ascending: false });
    setOrders((data ?? []) as AdminOrder[]);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    let list = orders;
    if (statusFilter !== 'toutes') list = list.filter((o) => o.status === statusFilter);
    const q = query.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (o) =>
          o.order_number.toLowerCase().includes(q) ||
          `${o.customer_first_name} ${o.customer_last_name}`.toLowerCase().includes(q) ||
          o.customer_email.toLowerCase().includes(q)
      );
    }
    return list;
  }, [orders, statusFilter, query]);

  async function changeStatus(order: AdminOrder, newStatus: string) {
    setBusyOrder(order.id);
    await supabase.from('orders').update({ status: newStatus }).eq('id', order.id);
    setOrders((prev) => prev.map((o) => (o.id === order.id ? { ...o, status: newStatus } : o)));
    setBusyOrder(null);
    setFlash(`Statut de ${order.order_number} changé en « ${ORDER_STATUS_LABELS[newStatus] ?? newStatus} ».`);
    setTimeout(() => setFlash(null), 3000);
  }

  async function resendFinalization(order: AdminOrder) {
    setBusyOrder(order.id);
    try {
      const { error } = await supabase.functions.invoke('order-emails', {
        body: { order_id: order.id, kind: 'finalization', resend: true },
      });
      setFlash(
        error
          ? 'L’e-mail n’a pas pu être envoyé. Veuillez réessayer plus tard.'
          : `L’e-mail de finalisation pour ${order.order_number} a été renvoyé.`
      );
    } catch {
      setFlash('L’e-mail n’a pas pu être envoyé. Veuillez réessayer plus tard.');
    }
    setBusyOrder(null);
    setTimeout(() => setFlash(null), 4000);
  }

  function exportCsv() {
    const header = [
      'Numéro de commande', 'Date', 'Statut', 'Prénom', 'Nom', 'E-mail', 'Téléphone',
      'Rue', 'Code postal', 'Localité', 'Sous-total (EUR)', 'Livraison (EUR)', 'Réduction (EUR)',
      'TVA (EUR)', 'Total (EUR)',
    ];
    const rows = filtered.map((o) => [
      o.order_number,
      new Date(o.created_at).toLocaleDateString('fr-BE'),
      o.customer_last_name,
      o.customer_email,
      o.customer_phone ?? '',
      o.shipping_street,
      o.shipping_plz,
      o.shipping_city,
      (o.subtotal_cents / 100).toFixed(2).replace('.', ','),
      (o.shipping_cents / 100).toFixed(2).replace('.', ','),
      (o.discount_cents / 100).toFixed(2).replace('.', ','),
      (o.tax_cents / 100).toFixed(2).replace('.', ','),
      (o.total_cents / 100).toFixed(2).replace('.', ','),
    ]);
    const csv =
      '\ufeff' +
      [header, ...rows].map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(';')).join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `commandes-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="p-6 lg:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl text-ink">Commandes</h1>
          <p className="mt-1 text-sm text-inkSoft">{filtered.length} sur {orders.length} commandes</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={load}
            className="p-2.5 border border-beige-300 rounded-lg text-inkSoft hover:text-forest-700 hover:border-forest-700 transition-colors"
            aria-label="Actualiser"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button
            onClick={exportCsv}
            disabled={filtered.length === 0}
            className="inline-flex items-center gap-2 border border-forest-700 text-forest-700 px-4 py-2.5 rounded-lg text-sm font-medium hover:bg-forest-50 transition-colors disabled:opacity-40"
          >
            <Download className="w-4 h-4" /> Export CSV
          </button>
        </div>
      </div>

      {flash && (
        <p className="mt-4 text-sm bg-forest-50 border border-forest-700/20 text-forest-700 rounded-lg px-4 py-2.5">
          {flash}
        </p>
      )}

      {/* Filter chips */}
      <div className="mt-6 flex flex-wrap gap-2">
        {['toutes', ...STATUSES].map((s) => (
          <button
            key={s}
            onClick={() => setStatusFilter(s)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors ${
              statusFilter === s ? 'bg-forest-700 text-white' : 'bg-white border border-beige-300 text-inkSoft hover:border-forest-700'
            }`}
          >
            {s === 'toutes' ? 'Toutes' : ORDER_STATUS_LABELS[s as OrderStatus] ?? s}
          </button>
        ))}
      </div>

      <div className="mt-4 relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-inkSoft" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Numéro, nom ou e-mail…"
          className="w-full border border-beige-300 rounded-lg pl-9 pr-3 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-forest-500"
        />
      </div>

      <div className="mt-4 bg-white rounded-lg border border-beige-200 overflow-x-auto">
        {loading ? (
          <div className="flex justify-center py-16"><Loader2 className="w-7 h-7 text-forest-700 animate-spin" /></div>
        ) : filtered.length === 0 ? (
          <p className="px-6 py-14 text-center text-sm text-inkSoft">Aucune commande trouvée.</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-beige-100 text-left text-inkSoft">
                <th className="px-4 py-3 font-medium" />
                <th className="px-4 py-3 font-medium">N°</th>
                <th className="px-4 py-3 font-medium">Client</th>
                <th className="px-4 py-3 font-medium">Date</th>
                <th className="px-4 py-3 font-medium">Total</th>
                <th className="px-4 py-3 font-medium">Statut</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((o) => (
                <OrderRow
                  key={o.id}
                  order={o}
                  expanded={expanded === o.id}
                  busy={busyOrder === o.id}
                  onToggle={() => setExpanded(expanded === o.id ? null : o.id)}
                  onStatus={(s) => changeStatus(o, s)}
                  onResend={() => resendFinalization(o)}
                />
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

function OrderRow({
  order, expanded, busy, onToggle, onStatus, onResend,
}: {
  order: AdminOrder;
  expanded: boolean;
  busy: boolean;
  onToggle: () => void;
  onStatus: (s: string) => void;
  onResend: () => void;
}) {
  return (
    <>
      <tr className="border-t border-beige-200 cursor-pointer hover:bg-beige-50" onClick={onToggle}>
        <td className="px-4 py-3 w-8">
          <ChevronDown className={`w-4 h-4 text-inkSoft transition-transform ${expanded ? 'rotate-180' : ''}`} />
        </td>
        <td className="px-4 py-3 font-medium text-ink">{order.order_number}</td>
        <td className="px-4 py-3">
          <p className="text-ink">{order.customer_first_name} {order.customer_last_name}</p>
          <p className="text-xs text-inkSoft">{order.customer_email}</p>
        </td>
        <td className="px-4 py-3 text-inkSoft">
          {new Date(order.created_at).toLocaleDateString('fr-BE')}
        </td>
        <td className="px-4 py-3 font-medium">{formatPrice(order.total_cents)}</td>
        <td className="px-4 py-3">
          <span
            className={`inline-block px-2.5 py-1 rounded-full text-xs font-medium ${
              order.status === 'cancelled'
                ? 'bg-error/10 text-error'
                : order.status === 'delivered'
                  ? 'bg-success/10 text-success'
                  : 'bg-beige-200 text-ink'
            }`}
          >
            {ORDER_STATUS_LABELS[order.status as OrderStatus] ?? order.status}
          </span>
        </td>
      </tr>
      {expanded && (
        <tr className="bg-beige-50">
          <td colSpan={6} className="px-4 py-4" onClick={(e) => e.stopPropagation()}>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wide text-inkSoft">Articles</h3>
                <ul className="mt-2 space-y-1.5 text-sm">
                  {order.order_items.map((it) => (
                    <li key={it.id} className="flex justify-between gap-2">
                      <span>
                        {it.quantity} × {it.product_name_snapshot}
                        {it.variant_label && <span className="text-inkSoft"> · {it.variant_label}</span>}
                      </span>
                      <span className="font-medium">{formatPrice(it.line_total_cents)}</span>
                    </li>
                  ))}
                </ul>
                <dl className="mt-3 pt-3 border-t border-beige-300 space-y-1 text-sm">
                  <div className="flex justify-between"><dt className="text-inkSoft">Sous-total</dt><dd>{formatPrice(order.subtotal_cents)}</dd></div>
                  {order.discount_cents > 0 && <div className="flex justify-between text-success"><dt>Réduction</dt><dd>−{formatPrice(order.discount_cents)}</dd></div>}
                  <div className="flex justify-between"><dt className="text-inkSoft">Livraison</dt><dd>{formatPrice(order.shipping_cents)}</dd></div>
                  <div className="flex justify-between"><dt className="text-inkSoft">TVA</dt><dd>{formatPrice(order.tax_cents)}</dd></div>
                  <div className="flex justify-between font-semibold"><dt>Total</dt><dd>{formatPrice(order.total_cents)}</dd></div>
                </dl>
              </div>
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wide text-inkSoft">Adresse de livraison</h3>
                <p className="mt-2 text-sm text-ink">
                  {order.customer_first_name} {order.customer_last_name}<br />
                  {order.shipping_street}<br />
                  {order.shipping_plz} {order.shipping_city}
                </p>
                {order.shipping_instructions && (
                  <p className="mt-2 text-xs text-inkSoft">Remarque : {order.shipping_instructions}</p>
                )}
                <h3 className="mt-5 text-xs font-semibold uppercase tracking-wide text-inkSoft">Actions</h3>
                <div className="mt-2 flex flex-wrap gap-2">
                  <select
                    value={order.status}
                    onChange={(e) => onStatus(e.target.value)}
                    className="border border-beige-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-forest-500"
                  >
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>{ORDER_STATUS_LABELS[s] ?? s}</option>
                    ))}
                  </select>
                  <button
                    onClick={onResend}
                    disabled={busy}
                    className="inline-flex items-center gap-1.5 border border-forest-700 text-forest-700 px-3.5 py-2 rounded-lg text-xs font-medium hover:bg-forest-50 disabled:opacity-50"
                  >
                    {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
                    Envoyer l’e-mail à nouveau
                  </button>
                </div>
              </div>
            </div>
          </td>
        </tr>
      )}
    </>
  );
}
