import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useCartStore, cartSubtotal } from '@/features/cart/cartStore';
import { useCatalog } from '@/features/shop/useCatalog';
import { useSettings } from '@/features/settings/SettingsContext';
import { findZoneForPlz } from '@/lib/api';
import { supabase } from '@/lib/supabase';
import { formatPrice } from '@/lib/utils';
import { setSeoMeta } from '@/lib/seo';
import { Lock, MailCheck, Loader2 } from 'lucide-react';

const schema = z.object({
  first_name: z.string().min(2, 'Veuillez indiquer votre prénom.'),
  last_name: z.string().min(2, 'Veuillez indiquer votre nom.'),
  email: z.string().email('Veuillez indiquer une adresse e-mail valide.'),
  phone: z.string().optional(),
  street: z.string().min(4, 'Veuillez indiquer la rue et le numéro.'),
  plz: z.string().regex(/^\d{4,5}$/, 'Veuillez indiquer un code postal valide.'),
  city: z.string().min(2, 'Veuillez indiquer la localité.'),
  instructions: z.string().optional(),
  billing_same: z.boolean(),
  billing_street: z.string().optional(),
  billing_plz: z.string().optional(),
  billing_city: z.string().optional(),
  terms: z.boolean().refine((v) => v === true, {
    message: 'Veuillez accepter les CGV et la déclaration de confidentialité.',
  }),
  newsletter: z.boolean().optional(),
}).refine(
  (data) => !data.billing_same || (data.billing_street && data.billing_plz && data.billing_city),
  { message: 'Veuillez indiquer l’adresse de facturation complète.', path: ['billing_street'] }
);

type FormData = z.infer<typeof schema>;

export function CheckoutPage() {
  const { zones } = useCatalog();
  const settings = useSettings();
  const navigate = useNavigate();
  const items = useCartStore((s) => s.items);
  const discountCodeId = useCartStore((s) => s.discountCodeId);
  const discountPercent = useCartStore((s) => s.discountPercent);
  const clear = useCartStore((s) => s.clear);
  const [zoneError, setZoneError] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    setSeoMeta({ title: 'Caisse – Bois de chauffage' });
  }, []);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { billing_same: false, newsletter: false },
  });

  const billingSame = watch('billing_same');
  const watchPlz = watch('plz');

  const subtotal = cartSubtotal(items);
  const zone = useMemo(
    () => (watchPlz && watchPlz.length === 5 ? findZoneForPlz(zones, watchPlz) : null),
    [zones, watchPlz]
  );
  const discount = Math.floor(subtotal * (discountPercent / 100));
  const shipping = zone
    ? zone.free_from_cents !== null && subtotal - discount >= zone.free_from_cents
      ? 0
      : zone.base_fee_cents
    : 0;
  const total = subtotal - discount + shipping;

  if (items.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16">
        <h1 className="font-display text-4xl text-ink">Caisse</h1>
        <p className="mt-4 text-inkSoft">
          Votre panier est vide.{' '}
          <Link to="/brennholz" className="text-forest-700 font-medium hover:underline">
            Voir l’assortiment
          </Link>
        </p>
      </div>
    );
  }

  async function onSubmit(data: FormData) {
    setSubmitError(null);
    if (!zone) {
      setZoneError(true);
      return;
    }
    setZoneError(false);

    try {
      const { data: result, error } = await supabase.rpc('create_guest_order', {
        payload: {
          first_name: data.first_name,
          last_name: data.last_name,
          email: data.email,
          phone: data.phone ?? '',
          street: data.street,
          plz: data.plz,
          city: data.city,
          instructions: data.instructions ?? '',
          billing_same: !billingSame,
          billing_street: data.billing_street ?? '',
          billing_plz: data.billing_plz ?? '',
          billing_city: data.billing_city ?? '',
          payment_method: null,
          discount_code_id: discountCodeId ?? '',
          ip: null,
          items: items.map((i) => ({
            product_id: i.product_id,
            variant_id: i.variant_id ?? '',
            variant_label: i.variant_label ?? '',
            quantity: i.quantity,
          })),
        },
      });

      if (error) throw error;
      if (!result || !result.order_number) throw new Error('unexpected_response');

      // Send customer finalization + admin notification e-mails via the edge function
      supabase.functions
        .invoke('order-emails', { body: { order_id: result.order_id, kind: 'finalization' } })
        .catch(() => undefined);

      clear();
      navigate(`/bestellung/danke?nr=${encodeURIComponent(result.order_number)}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      const messages: Record<string, string> = {
        invalid_email: 'L’adresse e-mail est invalide.',
        invalid_plz: 'Le code postal est invalide.',
        no_shipping_zone: 'La livraison n’est malheureusement pas possible pour ce code postal.',
        insufficient_stock: 'Un article n’est malheureusement plus disponible en quantité suffisante. Veuillez ajuster la quantité.',
        product_inactive: 'Un article n’est plus disponible.',
        empty_cart: 'Votre panier est vide.',
      };
      setSubmitError(messages[msg] ?? 'Une erreur s’est produite lors de la création de votre commande. Veuillez réessayer.');
    }
  }

  const finalizationNote =
    (settings.order_finalization?.note as string | undefined) ??
    'Après l’envoi du formulaire, vous recevrez un e-mail contenant un lien personnel pour finaliser votre commande.';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <h1 className="font-display text-4xl text-ink">Caisse</h1>
      <p className="mt-2 text-inkSoft flex items-center gap-2">
        <Lock className="w-4 h-4 text-forest-700" />
        Sans compte – vous confirmez votre commande facilement par e-mail.
      </p>

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-8 grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Form */}
        <div className="lg:col-span-2 space-y-6">
          <section className="bg-white rounded-lg border border-beige-200 p-6">
            <h2 className="font-display text-xl text-ink">Coordonnées</h2>
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Prénom" error={errors.first_name?.message}>
                <input {...register('first_name')} className={inputCls} autoComplete="given-name" />
              </Field>
              <Field label="Nom" error={errors.last_name?.message}>
                <input {...register('last_name')} className={inputCls} autoComplete="family-name" />
              </Field>
              <Field label="E-mail" error={errors.email?.message}>
                <input {...register('email')} type="email" className={inputCls} autoComplete="email" />
              </Field>
              <Field label="Téléphone (facultatif)" error={errors.phone?.message}>
                <input {...register('phone')} type="tel" className={inputCls} autoComplete="tel" />
              </Field>
            </div>
          </section>

          <section className="bg-white rounded-lg border border-beige-200 p-6">
            <h2 className="font-display text-xl text-ink">Adresse de livraison</h2>
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-6 gap-4">
              <div className="sm:col-span-6">
                <Field label="Rue et numéro" error={errors.street?.message}>
                  <input {...register('street')} className={inputCls} autoComplete="street-address" />
                </Field>
              </div>
              <div className="sm:col-span-2">
                <Field label="Code postal" error={errors.plz?.message}>
                  <input {...register('plz')} inputMode="numeric" maxLength={5} className={inputCls} autoComplete="postal-code" />
                </Field>
              </div>
              <div className="sm:col-span-4">
                <Field label="Localité" error={errors.city?.message}>
                  <input {...register('city')} className={inputCls} autoComplete="address-level2" />
                </Field>
              </div>
              <div className="sm:col-span-6">
                <Field label="Instructions de livraison (facultatif)" error={errors.instructions?.message}>
                  <textarea {...register('instructions')} rows={2} className={inputCls} />
                </Field>
              </div>
            </div>
            {zone && (
              <p className="mt-3 text-sm text-success">
                Livraison vers {zone.name} · Frais de livraison : {formatPrice(shipping)}
                {zone.delivery_days ? ` · env. ${zone.delivery_days} jours` : ''}
              </p>
            )}
            {watchPlz && watchPlz.length === 5 && !zone && (
              <p className="mt-3 text-sm text-error">
                La livraison n’est malheureusement pas possible pour ce code postal.
              </p>
            )}
          </section>

          <section className="bg-white rounded-lg border border-beige-200 p-6">
            <label className="flex items-center gap-3 font-medium text-ink cursor-pointer">
              <input type="checkbox" {...register('billing_same')} className="accent-forest-700 w-4 h-4" />
              Adresse de facturation différente
            </label>
            {billingSame && (
              <div className="mt-4 grid grid-cols-1 sm:grid-cols-6 gap-4">
                <div className="sm:col-span-6">
                  <Field label="Rue et numéro" error={errors.billing_street?.message}>
                    <input {...register('billing_street')} className={inputCls} />
                  </Field>
                </div>
                <div className="sm:col-span-2">
                  <Field label="Code postal" error={errors.billing_plz?.message}>
                    <input {...register('billing_plz')} inputMode="numeric" maxLength={5} className={inputCls} />
                  </Field>
                </div>
                <div className="sm:col-span-4">
                  <Field label="Localité" error={errors.billing_city?.message}>
                    <input {...register('billing_city')} className={inputCls} />
                  </Field>
                </div>
              </div>
            )}
          </section>

          <section className="bg-white rounded-lg border border-beige-200 p-6 space-y-4">
            <label className="flex items-start gap-3 text-sm cursor-pointer">
              <input type="checkbox" {...register('terms')} className="mt-0.5 accent-forest-700 w-4 h-4" />
              <span>
                J’accepte les{' '}
                <Link to="/agb" className="text-forest-700 underline">CGV</Link> et la{' '}
                <Link to="/datenschutz" className="text-forest-700 underline">déclaration de confidentialité</Link>. *
              </span>
            </label>
            {errors.terms && <p className="text-sm text-error">{errors.terms.message}</p>}
            <label className="flex items-start gap-3 text-sm cursor-pointer">
              <input type="checkbox" {...register('newsletter')} className="mt-0.5 accent-forest-700 w-4 h-4" />
              <span>
                Facultatif : recevoir la newsletter avec des offres promotionnelles (double opt-in, résiliable à tout moment).
              </span>
            </label>
          </section>
        </div>

        {/* Summary */}
        <div className="space-y-4">
          <div className="bg-white rounded-lg border border-beige-200 p-6 lg:sticky lg:top-24">
            <h2 className="font-display text-xl text-ink">Votre commande</h2>
            <ul className="mt-4 space-y-3 text-sm">
              {items.map((i) => (
                <li key={`${i.product_id}-${i.variant_id ?? 'b'}`} className="flex justify-between gap-2">
                  <span className="text-ink">
                    {i.quantity} × {i.name}
                    {i.variant_label && <span className="text-inkSoft"> · {i.variant_label}</span>}
                  </span>
                  <span className="font-medium shrink-0">{formatPrice(i.unit_price_cents * i.quantity)}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-4 pt-4 border-t border-beige-200 space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-inkSoft">Sous-total</dt>
                <dd>{formatPrice(subtotal)}</dd>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-success">
                  <dt>Remise ({discountPercent} %)</dt>
                  <dd>−{formatPrice(discount)}</dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="text-inkSoft">Livraison</dt>
                <dd>{zone ? formatPrice(shipping) : 'Saisir le code postal'}</dd>
              </div>
              <div className="flex justify-between text-base font-semibold border-t border-beige-200 pt-3">
                <dt>Total</dt>
                <dd>{formatPrice(total)}</dd>
              </div>
              <p className="text-xs text-inkSoft">
                TVA 19 % comprise ({formatPrice(Math.round(total - total / 1.19))})
              </p>
            </dl>

            {submitError && (
              <p className="mt-4 text-sm text-error bg-error/10 rounded-lg p-3">{submitError}</p>
            )}
            {zoneError && !zone && (
              <p className="mt-4 text-sm text-error bg-error/10 rounded-lg p-3">
                Veuillez saisir un code postal de livraison valide.
              </p>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="mt-6 w-full bg-forest-700 text-white px-6 py-3.5 rounded-lg font-semibold hover:bg-forest-600 transition-colors disabled:opacity-60 flex items-center justify-center gap-2"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Envoi en cours…
                </>
              ) : (
                <>
                  <MailCheck className="w-5 h-5" /> Envoyer la commande
                </>
              )}
            </button>
            <p className="mt-3 text-xs text-inkSoft leading-relaxed">{finalizationNote}</p>
          </div>
        </div>
      </form>
    </div>
  );
}

const inputCls =
  'w-full border border-beige-300 rounded-lg px-3 py-2.5 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-forest-500';

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-sm text-inkSoft">{label}</span>
      <div className="mt-1">{children}</div>
      {error && <span className="mt-1 block text-xs text-error">{error}</span>}
    </label>
  );
}
