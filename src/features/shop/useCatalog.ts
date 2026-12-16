import { useCallback, useEffect, useState } from 'react';
import { fetchCategories, fetchProducts, fetchShippingZones } from '@/lib/api';
import type { Category, Product, ShippingZone } from '@/types';

export function useCatalog() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [zones, setZones] = useState<ShippingZone[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [p, c, z] = await Promise.all([fetchProducts(), fetchCategories(), fetchShippingZones()]);
      setProducts(p);
      setCategories(c);
      setZones(z);
      setError(null);
    } catch {
      setError('Impossible de charger les produits. Veuillez réessayer plus tard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return { products, categories, zones, loading, error, reload: load };
}
