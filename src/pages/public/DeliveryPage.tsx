import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useCatalog } from '@/features/shop/useCatalog';
import { setSeoMeta } from '@/lib/seo';
import { formatPrice } from '@/lib/utils';
import { Truck, Package, Layers } from 'lucide-react';

export function DeliveryPage() {
  const { zones, loading } = useCatalog();

  useEffect(() => {
    setSeoMeta({
      title: 'Livraison – Bois de chauffage',
      description: 'Zones de livraison, frais et délais de livraison pour la Belgique.',
    });
  }, []);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <h1 className="font-display text-4xl text-ink">Livraison</h1>
      <p className="mt-2 text-inkSoft max-w-2xl">
        Nous livrons du bois de chauffage partout en Belgique, directement chez vous. Les frais de
        livraison dépendent de votre code postal – pour les commandes plus importantes, la part
        livraison est offerte.
      </p>

      <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-beige-100 rounded-lg p-6">
          <Truck className="w-8 h-8 text-forest-700" />
          <h2 className="font-display text-lg text-ink mt-3">Partout en Belgique</h2>
          <p className="mt-1 text-sm text-inkSoft">
            Livraison par transporteur, au bord du trottoir ou selon l’offre du transporteur.
          </p>
        </div>
        <div className="bg-beige-100 rounded-lg p-6">
          <Layers className="w-8 h-8 text-forest-700" />
          <h2 className="font-display text-lg text-ink mt-3">Livraison sur palettes</h2>
          <p className="mt-1 text-sm text-inkSoft">
            Les grandes quantités sont livrées solidement emballées sur palettes. Vous trouverez
            les conditions détaillées dans nos conditions de livraison.
          </p>
        </div>
        <div className="bg-beige-100 rounded-lg p-6">
          <Package className="w-8 h-8 text-forest-700" />
          <h2 className="font-display text-lg text-ink mt-3">Suivi de commande</h2>
          <p className="mt-1 text-sm text-inkSoft">
            Le statut de votre commande est visible{' '}
            <Link to="/sendungsverfolgung" className="text-forest-700 underline">ici</Link> – avec
            votre numéro de commande et votre adresse e-mail.
          </p>
        </div>
      </div>

      <h2 className="font-display text-2xl text-ink mt-12">Zones de livraison et frais</h2>
      {loading ? (
        <p className="mt-4 text-sm text-inkSoft">Chargement…</p>
      ) : zones.length === 0 ? (
        <p className="mt-4 text-sm text-inkSoft bg-beige-100 rounded-lg p-6">
          Les zones de livraison sont en cours de mise en place. Veuillez nous contacter pour
          connaître les conditions actuelles.
        </p>
      ) : (
        <div className="mt-6 overflow-x-auto">
          <table className="w-full text-sm bg-white rounded-lg border border-beige-200 overflow-hidden">
            <thead>
              <tr className="bg-forest-700 text-beige-100 text-left">
                <th className="px-4 py-3 font-medium">Zone</th>
                <th className="px-4 py-3 font-medium">Codes postaux</th>
                <th className="px-4 py-3 font-medium">Frais de livraison</th>
                <th className="px-4 py-3 font-medium">Gratuit à partir de</th>
                <th className="px-4 py-3 font-medium">Délai de livraison</th>
              </tr>
            </thead>
            <tbody>
              {zones.map((z) => (
                <tr key={z.id} className="border-t border-beige-200">
                  <td className="px-4 py-3 font-medium text-ink">{z.name}</td>
                  <td className="px-4 py-3 text-inkSoft">
                    {z.plz_prefixes.length > 8
                      ? `${z.plz_prefixes.slice(0, 8).join(', ')} …`
                      : z.plz_prefixes.join(', ')}
                  </td>
                  <td className="px-4 py-3">{formatPrice(z.base_fee_cents)}</td>
                  <td className="px-4 py-3">
                    {z.free_from_cents !== null ? formatPrice(z.free_from_cents) : '–'}
                  </td>
                  <td className="px-4 py-3">
                    {z.delivery_days ? `env. ${z.delivery_days} jours` : '–'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <p className="mt-6 text-sm text-inkSoft">
        Vous trouverez les détails dans nos{' '}
        <Link to="/versandbedingungen" className="text-forest-700 underline">conditions de livraison</Link>.
      </p>
    </div>
  );
}
