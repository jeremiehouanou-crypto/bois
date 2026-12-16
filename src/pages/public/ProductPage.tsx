import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ProductCard } from '@/components/shop/ProductCard';
import { EmptyState } from '@/components/ui/EmptyState';
import { useCartStore } from '@/features/cart/cartStore';
import { setSeoMeta, setJsonLd, productJsonLd } from '@/lib/seo';
import { formatPrice } from '@/lib/utils';
import type { Product } from '@/types';
import { TreePine, ShoppingCart, Check, Ruler, Droplets, Package, Truck } from 'lucide-react';

interface ProductPageProps {
  products: Product[];
}

export function ProductPage({ products }: ProductPageProps) {
  const { slug } = useParams<{ slug: string }>();
  const product = useMemo(() => products.find((p) => p.slug === slug) ?? null, [products, slug]);
  const [qty, setQty] = useState(1);
  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(null);
  const [activeImage, setActiveImage] = useState<string | null>(null);
  const [added, setAdded] = useState(false);
  const addItem = useCartStore((s) => s.addItem);

  useEffect(() => {
    setQty(1);
    setAdded(false);
    const firstVariant = product?.product_variants?.[0];
    setSelectedVariantId(product && (product.product_variants?.length ?? 0) > 0 ? firstVariant?.id ?? null : null);
    const primary = product?.product_images?.find((i) => i.is_primary) ?? product?.product_images?.[0];
    setActiveImage(primary?.url ?? null);
    // Only reset when a different product page is opened, not on catalog refetch.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product?.id]);

  useEffect(() => {
    if (!product) return;
    const primary = product.product_images?.find((i) => i.is_primary) ?? product.product_images?.[0];
    setSeoMeta({
      title: `${product.name} – Bois de chauffage`,
      description: product.description_short ?? undefined,
    });
    setJsonLd(productJsonLd({
      name: product.name,
      description: product.description_short,
      slug: product.slug,
      price_cents: product.price_cents,
      image_url: primary?.url ?? null,
      inStock: product.stock > 0 || (product.product_variants?.length ?? 0) > 0,
    }, window.location.origin));
    return () => setJsonLd(null);
  }, [product]);

  if (!product) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16">
        <EmptyState
          icon={<TreePine className="w-12 h-12" strokeWidth={1.5} />}
          title="Produit introuvable"
          text="Ce produit n’existe pas ou n’est plus disponible."
          actionLabel="Voir l’assortiment"
          actionTo="/brennholz"
        />
      </div>
    );
  }

  const variants = product.product_variants ?? [];
  const selectedVariant = variants.find((v) => v.id === selectedVariantId) ?? null;
  const unitPrice = selectedVariant ? selectedVariant.price_cents : product.price_cents;
  const maxStock = selectedVariant ? selectedVariant.stock : product.stock;
  const inStock = maxStock > 0;
  const images = product.product_images ?? [];
  const similar = products
    .filter((p) => p.id !== product.id && p.category_id === product.category_id)
    .slice(0, 4);

  function addToCart() {
    addItem({
      product_id: product!.id,
      slug: product!.slug,
      name: product!.name,
      image_url: activeImage,
      variant_id: selectedVariant?.id ?? null,
      variant_label: selectedVariant?.label ?? null,
      unit_price_cents: unitPrice,
      quantity: qty,
      max_stock: maxStock,
    });
    setAdded(true);
    window.setTimeout(() => setAdded(false), 2500);
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <nav aria-label="Breadcrumb" className="text-xs text-inkSoft mb-6">
        <Link to="/" className="hover:text-forest-700">Accueil</Link>
        <span className="mx-2">/</span>
        <Link to="/brennholz" className="hover:text-forest-700">Bois de chauffage</Link>
        <span className="mx-2">/</span>
        <span className="text-ink">{product.name}</span>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
        {/* Gallery */}
        <div>
          <div className="aspect-[4/3] rounded-lg overflow-hidden bg-beige-100 border border-beige-200">
            {activeImage ? (
              <img src={activeImage} alt={product.name} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-beige-300">
                <TreePine className="w-16 h-16" strokeWidth={1.5} />
              </div>
            )}
          </div>
          {images.length > 1 && (
            <div className="mt-3 flex gap-2 overflow-x-auto">
              {images.map((img) => (
                <button
                  key={img.id}
                  onClick={() => setActiveImage(img.url)}
                  aria-label={`Afficher l’image ${img.sort_order + 1}`}
                  className={`w-20 h-20 rounded-lg overflow-hidden border-2 shrink-0 transition-colors ${
                    activeImage === img.url ? 'border-forest-700' : 'border-transparent'
                  }`}
                >
                  <img src={img.url} alt="" className="w-full h-full object-cover" loading="lazy" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Details */}
        <div>
          {product.wood_type && (
            <p className="text-sm font-medium text-forest-700">{product.wood_type}</p>
          )}
          <h1 className="font-display text-3xl md:text-4xl text-ink mt-1">{product.name}</h1>

          <div className="mt-4 flex items-baseline gap-3">
            <span className="text-3xl font-semibold text-forest-700">{formatPrice(unitPrice)}</span>
            {product.compare_price_cents && product.compare_price_cents > unitPrice && (
              <span className="text-lg text-inkSoft line-through">
                {formatPrice(product.compare_price_cents)}
              </span>
            )}
          </div>
          <p className="text-xs text-inkSoft mt-1">TVA 19 % incluse, hors frais de livraison</p>

          {product.description_short && (
            <p className="mt-5 text-ink leading-relaxed">{product.description_short}</p>
          )}

          {/* Attributes – only shown when actually set */}
          <dl className="mt-6 grid grid-cols-2 gap-3 text-sm">
            {product.log_length_cm && (
              <div className="flex items-center gap-2 bg-beige-100 rounded-lg px-3 py-2.5">
                <Ruler className="w-4 h-4 text-forest-700 shrink-0" />
                <div>
                  <dt className="text-xs text-inkSoft">Longueur des bûches</dt>
                  <dd className="font-medium text-ink">{product.log_length_cm} cm</dd>
                </div>
              </div>
            )}
            {product.volume_label && (
              <div className="flex items-center gap-2 bg-beige-100 rounded-lg px-3 py-2.5">
                <Package className="w-4 h-4 text-forest-700 shrink-0" />
                <div>
                  <dt className="text-xs text-inkSoft">Volume</dt>
                  <dd className="font-medium text-ink">{product.volume_label}</dd>
                </div>
              </div>
            )}
            {product.moisture_rate !== null && product.moisture_rate !== undefined && (
              <div className="flex items-center gap-2 bg-beige-100 rounded-lg px-3 py-2.5">
                <Droplets className="w-4 h-4 text-forest-700 shrink-0" />
                <div>
                  <dt className="text-xs text-inkSoft">Humidité</dt>
                  <dd className="font-medium text-ink">{product.moisture_rate} %</dd>
                </div>
              </div>
            )}
            {product.delivery_days !== null && product.delivery_days !== undefined && (
              <div className="flex items-center gap-2 bg-beige-100 rounded-lg px-3 py-2.5">
                <Truck className="w-4 h-4 text-forest-700 shrink-0" />
                <div>
                  <dt className="text-xs text-inkSoft">Délai de livraison</dt>
                  <dd className="font-medium text-ink">
                    env. {product.delivery_days} {product.delivery_days === 1 ? 'jour' : 'jours'}
                  </dd>
                </div>
              </div>
            )}
          </dl>

          {/* Variants */}
          {variants.length > 0 && (
            <div className="mt-6">
              <p className="text-sm font-medium text-ink mb-2">Variante</p>
              <div className="flex flex-wrap gap-2">
                {variants.map((v) => (
                  <button
                    key={v.id}
                    onClick={() => setSelectedVariantId(v.id)}
                    disabled={v.stock === 0}
                    className={`px-4 py-2 rounded-lg border text-sm font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
                      selectedVariantId === v.id
                        ? 'border-forest-700 bg-forest-700 text-white'
                        : 'border-beige-300 bg-white text-ink hover:border-forest-700'
                    }`}
                  >
                    {v.label} · {formatPrice(v.price_cents)}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Quantity + Cart */}
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <div className="flex items-center border border-beige-300 rounded-lg overflow-hidden">
              <button
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="px-3 py-2 text-ink hover:bg-beige-100 transition-colors"
                aria-label="Réduire la quantité"
              >
                −
              </button>
              <span className="w-10 text-center text-sm font-medium" aria-live="polite">{qty}</span>
              <button
                onClick={() => setQty((q) => Math.min(maxStock || 999, q + 1))}
                className="px-3 py-2 text-ink hover:bg-beige-100 transition-colors"
                aria-label="Augmenter la quantité"
              >
                +
              </button>
            </div>
            <button
              onClick={addToCart}
              disabled={!inStock}
              className={`flex-1 min-w-48 flex items-center justify-center gap-2 px-6 py-3 rounded-lg font-semibold transition-colors ${
                inStock
                  ? 'bg-forest-700 text-white hover:bg-forest-600'
                  : 'bg-beige-200 text-inkSoft cursor-not-allowed'
              }`}
            >
              {added ? (
                <>
                  <Check className="w-5 h-5" /> Ajouté
                </>
              ) : (
                <>
                  <ShoppingCart className="w-5 h-5" /> Ajouter au panier
                </>
              )}
            </button>
          </div>

          <p className="mt-3 text-sm">
            {inStock ? (
              <span className="text-success">En stock ({maxStock} disponibles)</span>
            ) : (
              <span className="text-error">Actuellement épuisé</span>
            )}
          </p>

          {product.description_long && (
            <div className="mt-8 border-t border-beige-200 pt-6">
              <h2 className="font-display text-xl text-ink">Description du produit</h2>
              <p className="mt-3 text-inkSoft leading-relaxed whitespace-pre-line">
                {product.description_long}
              </p>
            </div>
          )}
        </div>
      </div>

      {similar.length > 0 && (
        <section className="mt-16">
          <h2 className="font-display text-2xl text-ink mb-6">Cela pourrait aussi vous plaire</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {similar.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
