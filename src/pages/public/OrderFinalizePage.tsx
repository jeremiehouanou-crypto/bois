import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import { setSeoMeta } from '@/lib/seo';
import { formatPrice } from '@/lib/utils';
import { CircleCheck, CircleX, Loader2, ShoppingBag } from 'lucide-react';

interface OrderSummary {
  status: 'pending' | 'invalid' | 'already_processed';
  order_number: string;
  order_status: string;
  customer_first_name: string;
  customer_last_name: string;
  subtotal_cents: number;
  shipping_cents: number;
  discount_cents: number;
  tax_cents: number;
  total_cents: number;
  payment_method: string | null;
  items: { name: string; variant: string | null; quantity: number; line_total_cents: number }[];
}

export function OrderFinalizePage() {
  const [params] = useSearchParams();
  const token = params.get('token');
  const [summary, setSummary] = useState<OrderSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [confirmed, setConfirmed] = useState(false);
  const [confirmError, setConfirmError] = useState<string | null>(null);

  useEffect(() => {
    setSeoMeta({ title: 'Confirmer la commande – Bois de chauffage' });
  }, []);

  useEffect(() => {
    if (!token) {
      setLoading(false);
      return;
    }
    let active = true;
    (async () => {
      try {
        const { data, error } = await supabase.rpc('get_order_by_token', { p_raw_token: token });
        if (!active) return;
        if (error || !data || data.status === 'invalid') {
          setSummary(null);
        } else {
          setSummary(data as OrderSummary);
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [token]);

  async function confirm() {
    if (!token) return;
    setConfirmError(null);
    const { data, error } = await supabase.rpc('confirm_order_by_token', { p_raw_token: token });
    if (error || !data || data.status === 'invalid') {
      setConfirmError('La confirmation a échoué. Le lien est peut-être expiré ou a déjà été utilisé.');
      return;
    }
    setConfirmed(true);
  }

  if (loading) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-24 text-center text-inkSoft">
        <Loader2 className="w-6 h-6 animate-spin mx-auto" />
      </div>
    );
  }

  if (!token || !summary) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <CircleX className="w-14 h-14 text-error mx-auto" />
        <h1 className="font-display text-3xl text-ink mt-6">Lien invalide</h1>
        <p className="mt-3 text-inkSoft leading-relaxed">
          Ce lien de confirmation est invalide ou expiré. Veuillez contacter notre service client
          via la <Link to="/kontakt" className="text-forest-700 underline">page de contact</Link>.
        </p>
      </div>
    );
  }

  if (confirmed || summary.status === 'already_processed') {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <CircleCheck className="w-14 h-14 text-success mx-auto" />
        <h1 className="font-display text-3xl text-ink mt-6">Commande confirmée</h1>
        <p className="mt-3 text-inkSoft">
          Votre commande <strong>{summary.order_number}</strong> a été confirmée avec succès. Un
          e-mail de confirmation est en route vers {summary.customer_first_name && 'vous'}.
        </p>
        <p className="mt-1 font-semibold text-ink">{formatPrice(summary.total_cents)}</p>
        <Link
          to="/"
          className="inline-block mt-8 bg-forest-700 text-white px-6 py-3 rounded-lg font-semibold hover:bg-forest-600 transition-colors"
        >
          Retour à l’accueil
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-12">
      <h1 className="font-display text-3xl text-ink">Finaliser la commande</h1>
      <p className="mt-2 text-inkSoft">
        Bonjour {summary.customer_first_name} {summary.customer_last_name}, veuillez confirmer votre
        commande <strong>{summary.order_number}</strong>.
      </p>

      <div className="mt-8 bg-white rounded-lg border border-beige-200 p-6">
        <h2 className="font-display text-xl text-ink flex items-center gap-2">
          <ShoppingBag className="w-5 h-5 text-forest-700" /> Articles
        </h2>
        <ul className="mt-4 space-y-3 text-sm">
          {summary.items.map((item, idx) => (
            <li key={idx} className="flex justify-between gap-2">
              <span>
                {item.quantity} × {item.name}
                {item.variant && <span className="text-inkSoft"> · {item.variant}</span>}
              </span>
              <span className="font-medium">{formatPrice(item.line_total_cents)}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-6 pt-4 border-t border-beige-200 space-y-2 text-sm">
          <div className="flex justify-between">
            <dt className="text-inkSoft">Sous-total</dt>
            <dd>{formatPrice(summary.subtotal_cents)}</dd>
          </div>
          {summary.discount_cents > 0 && (
            <div className="flex justify-between text-success">
              <dt>Remise</dt>
              <dd>−{formatPrice(summary.discount_cents)}</dd>
            </div>
          )}
          <div className="flex justify-between">
            <dt className="text-inkSoft">Livraison</dt>
            <dd>{formatPrice(summary.shipping_cents)}</dd>
          </div>
          <div className="flex justify-between text-base font-semibold border-t border-beige-200 pt-3">
            <dt>Total</dt>
            <dd>{formatPrice(summary.total_cents)}</dd>
          </div>
          <p className="text-xs text-inkSoft">
            TVA 19 % comprise ({formatPrice(summary.tax_cents)})
          </p>
        </dl>

        {confirmError && (
          <p className="mt-4 text-sm text-error bg-error/10 rounded-lg p-3">{confirmError}</p>
        )}

        <button
          onClick={confirm}
          className="mt-6 w-full bg-forest-700 text-white px-6 py-3.5 rounded-lg font-semibold hover:bg-forest-600 transition-colors"
        >
          Confirmer la commande
        </button>
        <p className="mt-3 text-xs text-inkSoft">
          En confirmant, vous acceptez nos CGV. Le lien ne fonctionne qu’une seule fois et est
          valable 48 heures.
        </p>
      </div>
    </div>
  );
}
