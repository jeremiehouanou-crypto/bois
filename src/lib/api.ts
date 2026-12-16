import { supabase } from '@/lib/supabase';
import type { Category, Product, ShippingZone, PublicSettings } from '@/types';

export async function fetchCategories(): Promise<Category[]> {
  const { data, error } = await supabase
    .from('categories')
    .select('*')
    .eq('is_active', true)
    .order('sort_order');
  if (error) throw error;
  return data ?? [];
}

export async function fetchProducts(): Promise<Product[]> {
  const { data, error } = await supabase
    .from('products')
    .select(
      `*,
       category:categories(*),
       product_images(*),
       product_keywords(*),
       product_variants(*)`
    )
    .eq('is_active', true)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as Product[];
}

export async function fetchProductBySlug(slug: string): Promise<Product | null> {
  const { data, error } = await supabase
    .from('products')
    .select(
      `*,
       category:categories(*),
       product_images(*),
       product_keywords(*),
       product_variants(*)`
    )
    .eq('slug', slug)
    .eq('is_active', true)
    .maybeSingle();
  if (error) throw error;
  return (data as Product) ?? null;
}

export async function fetchShippingZones(): Promise<ShippingZone[]> {
  const { data, error } = await supabase
    .from('shipping_zones')
    .select('*')
    .eq('is_active', true);
  if (error) throw error;
  return data ?? [];
}

export async function fetchPublicSettings(): Promise<PublicSettings> {
  const { data, error } = await supabase.rpc('get_public_settings');
  if (error) throw error;
  return (data as PublicSettings) ?? {};
}

export function findZoneForPlz(zones: ShippingZone[], plz: string): ShippingZone | null {
  let best: ShippingZone | null = null;
  let bestLen = -1;
  for (const zone of zones) {
    for (const prefix of zone.plz_prefixes) {
      if (prefix && plz.startsWith(prefix) && prefix.length > bestLen) {
        best = zone;
        bestLen = prefix.length;
      }
    }
  }
  return best;
}
