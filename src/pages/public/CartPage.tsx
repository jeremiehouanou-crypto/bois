import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useCartStore, cartSubtotal } from '@/features/cart/cartStore';
import { useCatalog } from '@/features/shop/useCatalog';
import { findZoneForPlz } from '@/lib/api';
import { supabase } from '@/lib/supabase';
import { formatPrice } from '@/lib/utils';
import { setSeoMeta } from '@/lib/seo';
import { Trash2, Minus, Plus, ShoppingCart, Tag, CheckCircle2, ArrowRight } from 'lucide-react';

const TAX_RATE = 0.19;

export function CartPage() {
  const { zones } = useCatalog();
  const items = useCartStore((s) => s.items);
  const setQuantity = useCartStore((s) => s.setQuantity);
  const removeItem = useCartStore((s) => s.removeItem);
  const discountCode = useCartStore((s) => s.discountCode);
  const discountPercent = useCartStore((s) => s.discountPercent);
  const setDiscount = useCartStore((s) => s.setDiscount);
  const clearDiscount = useCartStore((s) => s.clearDiscount);

  const [plz, setPlz] = useState('');
  const [codeInput, setCodeInput] = useState('');
  const [codeError, setCodeError] = useState<string | null>(null);
  const [codeChecking, setCodeChecking] = useState(false);

  useEffect(() => {
    setSeoMeta({ title: 'Panier – Bois de chauffage' });
  }, []);

  const subtotal = cartSubtotal(items);
  const zone = useMemo(
    () => (plz.length === 5 ? findZoneForPlz(zones, plz) : null),
    [zones, plz]
  );
  const discount = Math.floor(subtotal * (discountPercent / 100));
  const shipping =
    zone === null
      ? null
      : zone.free_from_cents !== null && subtotal - discount >= zone.free_from_cents
        ? 0
        : zone.base_fee_cents;
  const total = subtotal - discount + (shipping ?? 0);
  const tax = Math.round(total - total / (1 + TAX_RATE));

  async function applyCode(e: FormEvent) {
    e.preventDefault();
    setCodeError(null);
    setCodeChecking(true);
    try {
      const { data, error } = await supabase.rpc('validate_discount_code', {
        p_code: codeInput,
        p_email: null,
        p_subtotal: subtotal,
      });
      if (error) {
        const reason = error.message;
        const messages: Record<string, string> = {
          code_invalid: 'Ce code est invalide.',
          code_inactive: 'Ce code n’est plus actif.',
          code_expired: 'Ce code a expiré.',
          code_exhausted: 'Ce code a déjà été utilisé trop souvent.',
          code_min_order: 'Le montant minimum de commande pour ce code n’a pas été atteint.',
          code_already_used: 'Ce code a déjà été utilisé avec votre adresse e-mail.',
        };
        setCodeError(messages[reason] ?? 'Ce code ne peut pas être utilisé.');
        return;
      }
      const percent = typeof data === 'number' ? data : Number(data);
      setDiscount(null, codeInput.trim().toUpperCase(), percent);
    } catch {
      setCodeError('Le code n’a pas pu être vérifié. Veuillez réessayer plus tard.');
    } finally {
      setCodeChecking(false);
    }
  }

  if (items.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16">
        <h1 className="font-display text-4xl text-ink">Panier</h1>
        <div className="mt-8 text-center py-16 bg-beige-100 rounded-lg border border-beige-200">
          <ShoppingCart className="w-12 h-12 text-beige-400 mx-auto" strokeWidth={1.5} />
          <p className="mt-4 text-ink font-medium">Votre panier est vide.</p>
          <Link
            to="/brennholz"
            className="inline-block mt-6 bg-forest-700 text-white px-6 py-3 rounded-lg font-medium hover:bg-forest-600 transition-colors"
          >
            Découvrir notre bois de chauffage
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <h1 className="font-display text-4xl text-ink">Panier</h1>

      <div className="mt-8 grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Items */}
        <div className="lg:col-span-2 space-y-4">
          {items.map((item) => (
            <div
              key={`${item.product_id}-${item.variant_id ?? 'base'}`}
              className="flex gap-4 bg-white rounded-lg border border-beige-200 p-4"
            >
              <div className="w-20 h-20 rounded-lg overflow-hidden bg-beige-100 shrink-0">
                {item.image_url && (
                  <img src={item.image_url} alt="" className="w-full h-full object-cover" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex justify-between gap-2">
                  <div>
                    <Link
                      to={`/produkt/${item.slug}`}
                      className="font-medium text-ink hover:text-forest-700"
                    >
                      {item.name}
                    </Link>
                    {item.variant_label && (
                      <p className="text-xs text-inkSoft mt-0.5">{item.variant_label}</p>
                    )}
                  </div>
                  <button
                    onClick={() => removeItem(item.product_id, item.variant_id)}
                    aria-label={`Retirer ${item.name}`}
                    className="p-1.5 text-inkSoft hover:text-error transition-colors h-fit"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <div className="mt-3 flex items-center justify-between">
                  <div className="flex items-center border border-beige-300 rounded-lg overflow-hidden text-sm">
                    <button
                      onClick={() => setQuantity(item.product_id, item.variant_id, item.quantity - 1)}
                      className="px-2.5 py-1.5 hover:bg-beige-100"
                      aria-label="Réduire la quantité"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-8 text-center font-medium">{item.quantity}</span>
                    <button
                      onClick={() => setQuantity(item.product_id, item.variant_id, item.quantity + 1)}
                      disabled={item.quantity >= item.max_stock}
                      className="px-2.5 py-1.5 hover:bg-beige-100 disabled:opacity-30"
                      aria-label="Augmenter la quantité"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <p className="font-semibold text-ink">
                    {formatPrice(item.unit_price_cents * item.quantity)}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Summary */}
        <div className="space-y-4">
          <div className="bg-white rounded-lg border border-beige-200 p-6">
            <h2 className="font-display text-xl text-ink">Récapitulatif</h2>

            <div className="mt-4">
              <label htmlFor="plz" className="text-sm text-inkSoft">
                Zone de livraison (code postal)
              </label>
              <input
                id="plz"
                inputMode="numeric"
                pattern="\d{5}"
                maxLength={5}
                value={plz}
                onChange={(e) => setPlz(e.target.value.replace(/\D/g, ''))}
                placeholder="p. ex. 1000"
                className="mt-1 w-full border border-beige-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-forest-500"
              />
              {plz.length === 5 && !zone && (
                <p className="mt-1 text-xs text-error">
                  Aucune livraison n’est possible pour ce code postal.
                </p>
              )}
              {zone && shipping !== null && (
                <p className="mt-1 text-xs text-success">
                  Livraison vers {zone.name} : {formatPrice(shipping)}
                  {zone.free_from_cents !== null && shipping > 0 && (
                    <> (livraison gratuite à partir de {formatPrice(zone.free_from_cents)})</>
                  )}
                </p>
              )}
            </div>

            {/* Discount code */}
            <div className="mt-4">
              {discountCode ? (
                <div className="flex items-center justify-between bg-beige-100 rounded-lg px-3 py-2.5">
                  <span className="flex items-center gap-2 text-sm text-success font-medium">
                    <CheckCircle2 className="w-4 h-4" />
                    {discountCode} (−{discountPercent} %)
                  </span>
                  <button
                    onClick={clearDiscount}
                    className="text-xs text-inkSoft hover:text-error"
                    aria-label="Supprimer le code promo"
                  >
                    Supprimer
                  </button>
                </div>
              ) : (
                <form onSubmit={applyCode}>
                  <label htmlFor="promo" className="text-sm text-inkSoft flex items-center gap-1.5">
                    <Tag className="w-3.5 h-3.5" /> Code promo
                  </label>
                  <div className="mt-1 flex gap-2">
                    <input
                      id="promo"
                      value={codeInput}
                      onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                      placeholder="Saisir le code"
                      className="flex-1 border border-beige-300 rounded-lg px-3 py-2 text-sm uppercase focus:outline-none focus:ring-2 focus:ring-forest-500"
                    />
                    <button
                      type="submit"
                      disabled={codeChecking || !codeInput.trim()}
                      className="border border-forest-700 text-forest-700 px-4 rounded-lg text-sm font-medium hover:bg-forest-50 transition-colors disabled:opacity-50"
                    >
                      {codeChecking ? '…' : 'Vérifier'}
                    </button>
                  </div>
                  {codeError && <p className="mt-1 text-xs text-error">{codeError}</p>}
                </form>
              )}
            </div>

            <dl className="mt-6 space-y-2 text-sm border-t border-beige-200 pt-4">
              <div className="flex justify-between">
                <dt className="text-inkSoft">Sous-total</dt>
                <dd className="font-medium">{formatPrice(subtotal)}</dd>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-success">
                  <dt>Remise ({discountPercent} %)</dt>
                  <dd>−{formatPrice(discount)}</dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="text-inkSoft">Livraison</dt>
                <dd className="font-medium">
                  {shipping === null ? (
                    <span className="text-inkSoft text-xs">Saisir le code postal</span>
                  ) : (
                    formatPrice(shipping)
                  )}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-inkSoft">TVA comprise (19 %)</dt>
                <dd>{formatPrice(tax)}</dd>
              </div>
              <div className="flex justify-between border-t border-beige-200 pt-3 text-base font-semibold">
                <dt>Total</dt>
                <dd>{formatPrice(total)}</dd>
              </div>
            </dl>

            <Link
              to="/kasse"
              className={`mt-6 w-full flex items-center justify-center gap-2 px-6 py-3 rounded-lg font-semibold transition-colors ${
                zone ? 'bg-forest-700 text-white hover:bg-forest-600' : 'bg-beige-200 text-inkSoft pointer-events-none'
              }`}
              aria-disabled={!zone}
            >
              Passer à la caisse <ArrowRight className="w-4 h-4" />
            </Link>
            {!zone && (
              <p className="mt-2 text-xs text-inkSoft text-center">
                Veuillez d’abord saisir votre code postal.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
