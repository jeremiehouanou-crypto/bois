import { Link } from 'react-router-dom';
import { formatPrice } from '@/lib/utils';
import type { Product } from '@/types';
import { TreePine, PackageX } from 'lucide-react';

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const primary = product.product_images?.find((i) => i.is_primary) ?? product.product_images?.[0];
  const inStock = product.stock > 0;
  const hasVariants = (product.product_variants?.length ?? 0) > 0;

  return (
    <Link
      to={`/produkt/${product.slug}`}
      className="group block bg-white rounded-lg overflow-hidden border border-beige-200 hover:shadow-md transition-all duration-200 hover:scale-[1.02]"
    >
      <div className="aspect-[4/3] bg-beige-100 overflow-hidden relative">
        {primary ? (
          <img
            src={primary.url}
            alt={product.name}
            loading="lazy"
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-beige-300">
            <TreePine className="w-12 h-12" strokeWidth={1.5} />
          </div>
        )}
        {product.compare_price_cents && product.compare_price_cents > product.price_cents && (
          <span className="absolute top-3 left-3 bg-error text-white text-xs font-semibold px-2 py-1 rounded">
            Angebot
          </span>
        )}
        {!inStock && !hasVariants && (
          <span className="absolute top-3 right-3 bg-ink text-white text-xs font-semibold px-2 py-1 rounded">
            Ausverkauft
          </span>
        )}
      </div>
      <div className="p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-display text-lg text-ink leading-snug group-hover:text-forest-700 transition-colors">
            {product.name}
          </h3>
          <div className="text-right shrink-0">
            {product.compare_price_cents && product.compare_price_cents > product.price_cents && (
              <div className="text-xs text-inkSoft line-through">
                {formatPrice(product.compare_price_cents)}
              </div>
            )}
            <div className="font-semibold text-forest-700">{formatPrice(product.price_cents)}</div>
          </div>
        </div>
        <p className="mt-1 text-sm text-inkSoft">
          {[
            product.wood_type,
            product.log_length_cm ? `${product.log_length_cm} cm` : null,
            product.volume_label,
          ]
            .filter(Boolean)
            .join(' · ')}
        </p>
        <div className="mt-3 flex items-center gap-2 text-xs">
          {hasVariants ? (
            <span className="text-beige-400">Variantes disponibles</span>
          ) : inStock ? (
            <span className="inline-flex items-center gap-1 text-success">
              <span className="w-1.5 h-1.5 rounded-full bg-success" />
              En stock
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-error">
              <PackageX className="w-3.5 h-3.5" />
              Actuellement épuisé
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
