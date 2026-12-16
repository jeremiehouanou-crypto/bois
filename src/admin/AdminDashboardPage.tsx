import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import { ORDER_STATUS_LABELS } from '@/types';
import { formatPrice } from '@/lib/utils';
import { Package, ClipboardList, Users, Percent, Plus, ArrowRight, Loader2 } from 'lucide-react';

interface DashboardData {
  openOrders: number;
  totalOrders: number;
  revenueCents: number;
  productCount: number;
  subscriberCount: number;
  recentOrders: Array<{
    id: string;
    order_number: string;
    customer_last_name: string;
    total_cents: number;
    status: string;
    created_at: string;
  }>;
}

export function AdminDashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const [ordersRes, productsRes, subsRes, recentRes] = await Promise.all([
        supabase.from('orders').select('id,status,total_cents'),
        supabase.from('products').select('id',{ count: 'exact' }),
        supabase.from('newsletter_subscribers').select('id',{ count: 'exact' }),
        supabase
          .from('orders')
          .select('id,order_number,customer_last_name,total_cents,status,created_at')
          .order('created_at', { ascending: false })
          .limit(5),
      ]);

      const orders = ordersRes.data ?? [];
      const open = orders.filter((o) => ['awaiting_email_confirmation','pending_payment','paid','processing','in_delivery'].includes(o.status));
      const revenue = orders
        .filter((o) => o.status !== 'cancelled')
        .reduce((sum, o) => sum + (o.total_cents ?? 0), 0);

      setData({
        openOrders: open.length,
        totalOrders: orders.length,
        revenueCents: revenue,
        productCount: productsRes.count ?? 0,
        subscriberCount: subsRes.count ?? 0,
        recentOrders: (recentRes.data ?? []) as DashboardData['recentOrders'],
      });
      setLoading(false);
    })();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="w-8 h-8 text-forest-700 animate-spin" />
      </div>
    );
  }
  if (!data) return null;

  const kpis = [
    { label: 'Commandes en attente', value: String(data.openOrders), icon: ClipboardList, hint: `${data.totalOrders} au total` },
    { label: 'Chiffre d’affaires', value: formatPrice(data.revenueCents), icon: Percent, hint: 'hors annulations' },
    { label: 'Produits actifs', value: String(data.productCount), icon: Package, hint: data.productCount === 0 ? 'Catalogue vide' : 'au catalogue' },
    { label: 'Abonnés newsletter', value: String(data.subscriberCount), icon: Users, hint: 'par double opt-in' },
  ];

  return (
    <div className="p-6 lg:p-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-3xl text-ink">Dashboard</h1>
          <p className="mt-1 text-sm text-inkSoft">Bon retour parmi nous.</p>
        </div>
        <Link
          to="/admin/produkte"
          className="hidden sm:inline-flex items-center gap-2 bg-forest-700 text-white px-4 py-2.5 rounded-lg text-sm font-medium hover:bg-forest-600 transition-colors"
        >
          <Plus className="w-4 h-4" /> Ajouter un produit
        </Link>
      </div>

      <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpis.map(({ label, value, icon: Icon, hint }) => (
          <div key={label} className="bg-white rounded-lg border border-beige-200 p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-inkSoft">{label}</p>
              <Icon className="w-5 h-5 text-forest-700" />
            </div>
            <p className="mt-2 text-2xl font-semibold text-ink">{value}</p>
            <p className="mt-1 text-xs text-inkSoft">{hint}</p>
          </div>
        ))}
      </div>

      <div className="mt-8 bg-white rounded-lg border border-beige-200">
        <div className="px-5 py-4 border-b border-beige-200 flex items-center justify-between">
          <h2 className="font-display text-xl text-ink">Dernières commandes</h2>
          <Link to="/admin/bestellungen" className="text-sm text-forest-700 hover:underline inline-flex items-center gap-1">
            Tout voir <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
        {data.recentOrders.length === 0 ? (
          <p className="px-5 py-8 text-sm text-inkSoft">
            Aucune commande pour le moment. Dès qu’un client commande, elle apparaît ici.
          </p>
        ) : (
          <ul className="divide-y divide-beige-200">
            {data.recentOrders.map((o) => (
              <li key={o.id} className="px-5 py-3 flex items-center justify-between text-sm">
                <div>
                  <p className="font-medium text-ink">{o.order_number}</p>
                  <p className="text-xs text-inkSoft">
                    {o.customer_last_name} · {new Date(o.created_at).toLocaleDateString('fr-BE')}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-medium text-ink">{formatPrice(o.total_cents)}</p>
                  <p className="text-xs text-inkSoft">{ORDER_STATUS_LABELS[o.status] ?? o.status}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
