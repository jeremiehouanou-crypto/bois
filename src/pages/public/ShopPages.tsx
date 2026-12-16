import { useMemo, useState, useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ProductCard } from '@/components/shop/ProductCard';
import { EmptyState } from '@/components/ui/EmptyState';
import { setSeoMeta, setJsonLd, breadcrumbJsonLd } from '@/lib/seo';
import { normalizeText } from '@/lib/utils';
import type { Product } from '@/types';
import { TreePine } from 'lucide-react';

interface ShopPageProps {
  products: Product[];
}

type SortKey = 'newest' | 'price_asc' | 'price_desc';

export function ShopPage({ products }: ShopPageProps) {
  const [sort, setSort] = useState<SortKey>('newest');

  useEffect(() => {
    setSeoMeta({
      title: 'Acheter du bois de chauffage – Bois de chauffage',
      description: 'Tout notre assortiment : bois de chauffage, bois de cheminée, briquettes et plus.',
    });
    setJsonLd(
      breadcrumbJsonLd(
        [
          { name: 'Accueil', path: '/' },
          { name: 'Bois de chauffage', path: '/brennholz' },
        ],
        window.location.origin
      )
    );
    return () => setJsonLd(null);
  }, []);

  const sorted = useMemo(() => {
    const list = [...products];
    if (sort === 'price_asc') list.sort((a, b) => a.price_cents - b.price_cents);
    if (sort === 'price_desc') list.sort((a, b) => b.price_cents - a.price_cents);
    if (sort === 'newest') list.sort((a, b) => b.created_at.localeCompare(a.created_at));
    return list;
  }, [products, sort]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <nav aria-label="Breadcrumb" className="text-xs text-inkSoft mb-4">
        <Link to="/" className="hover:text-forest-700">Accueil</Link>
        <span className="mx-2">/</span>
        <span className="text-ink">Bois de chauffage</span>
      </nav>
      <h1 className="font-display text-4xl text-ink">Bois de chauffage</h1>
      <p className="mt-2 text-inkSoft">Tout notre assortiment en un coup d’œil.</p>

      <div className="mt-6 flex items-center justify-between gap-4">
        <p className="text-sm text-inkSoft">
          {products.length} {products.length === 1 ? 'produit' : 'produits'}
        </p>
        <label className="text-sm text-inkSoft flex items-center gap-2">
          Trier :
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as SortKey)}
            className="border border-beige-200 rounded-lg px-3 py-1.5 text-sm text-ink bg-white focus:outline-none focus:ring-2 focus:ring-forest-500"
          >
            <option value="newest">Nouveautés</option>
            <option value="price_asc">Prix croissant</option>
            <option value="price_desc">Prix décroissant</option>
          </select>
        </label>
      </div>

      <div className="mt-8">
        {products.length === 0 ? (
          <EmptyState
            icon={<TreePine className="w-12 h-12" strokeWidth={1.5} />}
            title="Aucun produit pour le moment"
            text="Notre assortiment est en cours de mise en place. Revenez nous voir bientôt."
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {sorted.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function CategoryPage({ products }: ShopPageProps) {
  const { slug } = useParams<{ slug: string }>();
  const filtered = useMemo(
    () => products.filter((p) => p.category?.slug === slug),
    [products, slug]
  );
  const categoryName = filtered[0]?.category?.name ?? 'Catégorie';

  useEffect(() => {
    setSeoMeta({ title: `${categoryName} – Bois de chauffage` });
  }, [categoryName]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <nav aria-label="Breadcrumb" className="text-xs text-inkSoft mb-4">
        <Link to="/" className="hover:text-forest-700">Accueil</Link>
        <span className="mx-2">/</span>
        <Link to="/brennholz" className="hover:text-forest-700">Bois de chauffage</Link>
        <span className="mx-2">/</span>
        <span className="text-ink">{categoryName}</span>
      </nav>
      <h1 className="font-display text-4xl text-ink">{categoryName}</h1>
      <div className="mt-8">
        {filtered.length === 0 ? (
          <EmptyState
            icon={<TreePine className="w-12 h-12" strokeWidth={1.5} />}
            title="Aucun produit dans cette catégorie"
            text="Cette catégorie est en cours de mise en place."
            actionLabel="Voir tous les produits"
            actionTo="/brennholz"
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filtered.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function WoodTypesPage({ products }: ShopPageProps) {
  const { type } = useParams<{ type: string }>();

  useEffect(() => {
    setSeoMeta({
      title: type ? `${type} – Essences de bois – Bois de chauffage` : 'Essences de bois – Bois de chauffage',
    });
  }, [type]);

  const filtered = useMemo(() => {
    if (!type) return products;
    return products.filter((p) => normalizeText(p.wood_type ?? '') === normalizeText(type));
  }, [products, type]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <nav aria-label="Breadcrumb" className="text-xs text-inkSoft mb-4">
        <Link to="/" className="hover:text-forest-700">Accueil</Link>
        <span className="mx-2">/</span>
        <span className="text-ink">{type ?? 'Essences de bois'}</span>
      </nav>
      <h1 className="font-display text-4xl text-ink">{type ?? 'Essences de bois'}</h1>
      <p className="mt-2 text-inkSoft">
        {type
          ? `Tous les produits en ${type}.`
          : 'Choisissez une essence de bois pour trouver les produits adaptés.'}
      </p>

      {!type && (
        <div className="mt-6 flex flex-wrap gap-2">
          {['Chêne', 'Hêtre', 'Frêne', 'Pin', 'Épicéa', 'Bouleau'].map((t) => (
            <Link
              key={t}
              to={`/holzarten/${encodeURIComponent(t)}`}
              className="px-4 py-2 rounded-full border border-beige-300 bg-white text-sm font-medium text-ink hover:border-forest-700 hover:text-forest-700 transition-colors"
            >
              {t}
            </Link>
          ))}
        </div>
      )}

      <div className="mt-8">
        {filtered.length === 0 ? (
          <EmptyState
            icon={<TreePine className="w-12 h-12" strokeWidth={1.5} />}
            title="Aucun produit trouvé"
            text={
              type
                ? `Aucun produit en ${type} n’est disponible pour le moment.`
                : 'Il n’y a pas encore de produits disponibles.'
            }
            actionLabel="Voir tout l’assortiment"
            actionTo="/brennholz"
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filtered.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
