export interface Category {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  image_url: string | null;
  is_active: boolean;
  sort_order: number;
}

export interface ProductImage {
  id: string;
  product_id: string;
  url: string;
  sort_order: number;
  is_primary: boolean;
}

export interface ProductVariant {
  id: string;
  product_id: string;
  label: string;
  price_cents: number;
  stock: number;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  price_cents: number;
  compare_price_cents: number | null;
  category_id: string | null;
  wood_type: string | null;
  description_short: string | null;
  description_long: string | null;
  log_length_cm: number | null;
  volume_label: string | null;
  moisture_rate: number | null;
  stock: number;
  delivery_days: number | null;
  is_active: boolean;
  is_featured: boolean;
  created_at: string;
  updated_at: string;
  category?: Category | null;
  product_images?: ProductImage[];
  product_keywords?: { id: string; keyword: string }[];
  product_variants?: ProductVariant[];
}

export interface ShippingZone {
  id: string;
  name: string;
  plz_prefixes: string[];
  base_fee_cents: number;
  free_from_cents: number | null;
  delivery_days: number | null;
  is_active: boolean;
}

export interface CartItem {
  product_id: string;
  slug: string;
  name: string;
  image_url: string | null;
  variant_id: string | null;
  variant_label: string | null;
  unit_price_cents: number;
  quantity: number;
  max_stock: number;
}

export type OrderStatus =
  | 'awaiting_email_confirmation'
  | 'pending_payment'
  | 'paid'
  | 'processing'
  | 'shipped'
  | 'in_delivery'
  | 'delivered'
  | 'cancelled'
  | 'refunded';

export const ORDER_STATUS_LABELS: Record<string, string> = {
  awaiting_email_confirmation: 'En attente de confirmation par e-mail',
  pending_payment: 'En attente de paiement',
  paid: 'Payée',
  processing: 'En préparation',
  shipped: 'Expédiée',
  in_delivery: 'En cours de livraison',
  delivered: 'Livrée',
  cancelled: 'Annulée',
  refunded: 'Remboursée',
};

export interface PublicSettings {
  contact?: {
    company?: string;
    street?: string;
    plz?: string;
    city?: string;
    email?: string;
    phone?: string;
    hours?: string;
    facebook?: string;
    instagram?: string;
  };
  payments?: {
    stripe_enabled?: boolean;
    paypal_enabled?: boolean;
    invoice_enabled?: boolean;
    prepayment_enabled?: boolean;
  };
  newsletter_popup?: {
    enabled?: boolean;
    percent?: number;
    title?: string;
    text?: string;
    delay_seconds?: number;
  };
  order_finalization?: {
    mode?: string;
    note?: string;
  };
  shipping_notice?: {
    text?: string;
  };
  [key: string]: unknown;
}
