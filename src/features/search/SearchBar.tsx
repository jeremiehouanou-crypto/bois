import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Fuse from 'fuse.js';
import { Search, X } from 'lucide-react';
import { normalizeText, formatPrice } from '@/lib/utils';
import type { Product } from '@/types';

interface SearchBarProps {
  products: Product[];
}

export function SearchBar({ products }: SearchBarProps) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const containerRef = useRef<HTMLDivElement>(null);

  const fuse = useMemo(
    () =>
      new Fuse(products, {
        keys: [
          { name: 'name', weight: 3 },
          { name: 'wood_type', weight: 2 },
          { name: 'category.name', weight: 2 },
          { name: 'product_keywords.keyword', weight: 2 },
          { name: 'description_short', weight: 1 },
        ],
        threshold: 0.4,
        ignoreLocation: true,
      }),
    [products]
  );

  const normalizedQuery = normalizeText(query.trim());
  const results = useMemo(() => {
    if (normalizedQuery.length < 2) return [];
    return fuse.search(normalizedQuery).map((r) => r.item).slice(0, 6);
  }, [fuse, normalizedQuery]);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  return (
    <div ref={containerRef} className="relative w-full max-w-xs">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-inkSoft" />
        <input
          type="search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') setOpen(false);
          }}
          placeholder="Rechercher…"
          aria-label="Recherche de produits"
          className="w-full bg-white border border-beige-200 rounded-lg pl-9 pr-8 py-2 text-sm text-ink placeholder:text-inkSoft/60 focus:outline-none focus:ring-2 focus:ring-forest-500"
        />
        {query && (
          <button
            onClick={() => setQuery('')}
            aria-label="Effacer la recherche"
            className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-inkSoft hover:text-ink"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {open && normalizedQuery.length >= 2 && (
        <div className="absolute z-50 mt-2 w-full bg-white rounded-lg border border-beige-200 shadow-lg overflow-hidden">
          {results.length === 0 ? (
            <p className="px-4 py-3 text-sm text-inkSoft">
              Aucun résultat pour « {query} ».
            </p>
          ) : (
            <ul>
              {results.map((p) => {
                const primary = p.product_images?.find((i) => i.is_primary) ?? p.product_images?.[0];
                return (
                  <li key={p.id}>
                    <button
                      onClick={() => {
                        setOpen(false);
                        setQuery('');
                        navigate(`/produkt/${p.slug}`);
                      }}
                      className="w-full flex items-center gap-3 px-4 py-2.5 text-left hover:bg-beige-100 transition-colors"
                    >
                      <div className="w-10 h-10 rounded bg-beige-100 overflow-hidden shrink-0 flex items-center justify-center">
                        {primary && (
                          <img src={primary.url} alt="" className="w-full h-full object-cover" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-ink truncate">{p.name}</div>
                        <div className="text-xs text-inkSoft">{formatPrice(p.price_cents)}</div>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
