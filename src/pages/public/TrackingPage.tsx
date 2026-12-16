import { useEffect, useState, type FormEvent } from 'react';
import { supabase } from '@/lib/supabase';
import { setSeoMeta } from '@/lib/seo';
import { formatPrice, formatDate } from '@/lib/utils';
import { ORDER_STATUS_LABELS, type OrderStatus } from '@/types';
import { PackageSearch, Search } from 'lucide-react';
interface TrackResult {
  status: 'found' | 'not_found';
  order_number: string;
  order_status: OrderStatus;
  payment_status: string;
  total_cents: number;
  created_at: string;
}

export function TrackingPage() {
  const [orderNumber, setOrderNumber] = useState('');
  const [email, setEmail] = useState('');
  const [result, setResult] = useState<TrackResult | null>(null);
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setSeoMeta({ title: 'Suivi de commande – Bois de chauffage' });
  }, []);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setResult(null);
    try {
      const { data, error } = await supabase.rpc('track_order', {
        p_order_number: orderNumber.trim(),
        p_email: email.trim(),
      });
      if (!error && data) setResult(data as TrackResult);
    } finally {
      setLoading(false);
      setSearched(true);
    }
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-12">
      <h1 className="font-display text-4xl text-ink">Suivi de commande</h1>
      <p className="mt-2 text-inkSoft">
        Saisissez votre numéro de commande et votre adresse e-mail pour voir le statut de votre
        commande.
      </p>

      <form onSubmit={submit} className="mt-8 bg-white rounded-lg border border-beige-200 p-6 space-y-4">
        <label className="block">
          <span className="text-sm text-inkSoft">Numéro de commande (p. ex. HK-20250101-AB12CD)</span>
          <input
            required
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value.toUpperCase())}
            className="mt-1 w-full border border-beige-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-forest-500"
            placeholder="HK-…"
          />
        </label>
        <label className="block">
          <span className="text-sm text-inkSoft">Adresse e-mail</span>
          <input
            required
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1 w-full border border-beige-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-forest-500"
            placeholder="nom@exemple.be"
          />
        </label>
        <button
          type="submit"
          disabled={loading}
          className="w-full bg-forest-700 text-white py-3 rounded-lg font-semibold hover:bg-forest-600 transition-colors disabled:opacity-60 flex items-center justify-center gap-2"
        >
          <Search className="w-4 h-4" />
          {loading ? 'Recherche en cours…' : 'Vérifier le statut'}
        </button>
      </form>

      {searched && result && result.status === 'found' && (
        <div className="mt-6 bg-beige-100 rounded-lg border border-beige-200 p-6 animate-fade-in">
          <h2 className="font-display text-xl text-ink">Commande {result.order_number}</h2>
          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-inkSoft">Status</dt>
              <dd className="font-semibold text-forest-700">
                {ORDER_STATUS_LABELS[result.order_status] ?? result.order_status}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-inkSoft">Date de commande</dt>
              <dd>{formatDate(result.created_at)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-inkSoft">Montant de la commande</dt>
              <dd>{formatPrice(result.total_cents)}</dd>
            </div>
          </dl>
        </div>
      )}

      {searched && (!result || result.status === 'not_found') && !loading && (
        <div className="mt-6 text-center bg-beige-100 rounded-lg border border-beige-200 p-8">
          <PackageSearch className="w-10 h-10 text-beige-400 mx-auto" />
          <p className="mt-3 text-inkSoft">
            Aucune commande n’a été trouvée pour cette combinaison de numéro de commande et
            d’adresse e-mail. Veuillez vérifier vos données.
          </p>
        </div>
      )}
    </div>
  );
}
