import { useEffect, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import { useSettings } from '@/features/settings/SettingsContext';
import { setSeoMeta } from '@/lib/seo';
import { formatPrice } from '@/lib/utils';
import { Search, Package, MapPin, Clock, Mail, CheckCircle2 } from 'lucide-react';

/* ---------------- Order tracking ---------------- */

interface TrackedOrder {
  order_number: string;
  status: string;
  total_cents: number;
  created_at: string;
  first_name: string;
  last_name: string;
  city: string;
}

export function TrackingPage() {
  const [params] = useSearchParams();
  const [orderNumber, setOrderNumber] = useState(params.get('nr') ?? '');
  const [email, setEmail] = useState('');
  const [order, setOrder] = useState<TrackedOrder | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setSeoMeta({ title: 'Suivre ma commande – Bois de chauffage' });
  }, []);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setOrder(null);
    setLoading(true);
    const { data, error: rpcError } = await supabase.rpc('track_order', {
      p_order_number: orderNumber.trim().toUpperCase(),
      p_email: email.trim().toLowerCase(),
    });
    setLoading(false);
    if (rpcError || !data || (Array.isArray(data) && data.length === 0)) {
      setError('Aucune commande n’a été trouvée pour cette combinaison de numéro de commande et d’adresse e-mail.');
      return;
    }
    setOrder((Array.isArray(data) ? data[0] : data) as TrackedOrder);
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-16">
      <h1 className="font-display text-4xl text-ink">Suivre ma commande</h1>
      <p className="mt-2 text-inkSoft">Saisissez votre numéro de commande et votre adresse e-mail.</p>
      <form onSubmit={submit} className="mt-8 bg-white rounded-lg border border-beige-200 p-6 space-y-4">
        <label className="block">
          <span className="text-sm text-inkSoft">Numéro de commande</span>
          <input
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value)}
            placeholder="p. ex. HK-2025-0001"
            className="mt-1 w-full border border-beige-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-forest-500"
          />
        </label>
        <label className="block">
          <span className="text-sm text-inkSoft">E-mail</span>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1 w-full border border-beige-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-forest-500"
          />
        </label>
        {error && <p className="text-sm text-error">{error}</p>}
        <button
          type="submit"
          disabled={loading}
          className="w-full bg-forest-700 text-white px-6 py-3 rounded-lg font-semibold hover:bg-forest-600 transition-colors disabled:opacity-60 flex items-center justify-center gap-2"
        >
          <Search className="w-4 h-4" /> {loading ? 'Recherche…' : 'Rechercher la commande'}
        </button>
      </form>

      {order && (
        <div className="mt-6 bg-beige-100 rounded-lg border border-beige-200 p-6">
          <h2 className="font-display text-xl text-ink">Commande {order.order_number}</h2>
          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between"><dt className="text-inkSoft">Status</dt><dd className="font-medium">{order.status}</dd></div>
            <div className="flex justify-between"><dt className="text-inkSoft">Total</dt><dd className="font-medium">{formatPrice(order.total_cents)}</dd></div>
            <div className="flex justify-between"><dt className="text-inkSoft">Date de commande</dt><dd className="font-medium">{new Date(order.created_at).toLocaleDateString('fr-BE')}</dd></div>
            <div className="flex justify-between"><dt className="text-inkSoft">Lieu de livraison</dt><dd className="font-medium">{order.city}</dd></div>
          </dl>
          <p className="mt-4 text-xs text-inkSoft">
            Des questions sur votre commande ？ <Link to="/kontakt" className="text-forest-700 underline">Contactez-nous</Link>.
          </p>
        </div>
      )}
    </div>
  );
}

/* ---------------- Contact ---------------- */

export function ContactPage() {
  const settings = useSettings();
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({ name: '', email: '', message: '' });

  useEffect(() => {
    setSeoMeta({ title: 'Contact – Bois de chauffage' });
  }, []);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSending(true);
    try {
      const { error: fnError } = await supabase.functions.invoke('contact', {
        body: { name: form.name, email: form.email, message: form.message },
      });
      if (fnError) throw fnError;
      setSent(true);
    } catch {
      setError('Votre message n’a pas pu être envoyé. Veuillez réessayer plus tard.');
    } finally {
      setSending(false);
    }
  }

  const contact = settings.contact ?? {};

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
      <h1 className="font-display text-4xl text-ink">Contact</h1>
      <p className="mt-2 text-inkSoft">Nous sommes heureux de vous aider.</p>

      <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {contact.company && (
                  <div className="sm:col-span-2 flex items-center gap-3 bg-white rounded-lg border border-beige-200 p-4">
                    <MapPin className="w-5 h-5 text-forest-700" />
                    <div>
                      <p className="text-sm text-inkSoft">Société</p>
                      <p className="font-medium text-ink">{contact.company}</p>
                    </div>
                  </div>
                )}
          {contact.email && (
            <div className="flex items-center gap-3 bg-white rounded-lg border border-beige-200 p-4">
              <Mail className="w-5 h-5 text-forest-700" />
              <div>
                <p className="text-sm text-inkSoft">E-mail</p>
                <a href={`mailto:${contact.email}`} className="font-medium text-ink hover:text-forest-700">{contact.email}</a>
              </div>
            </div>
          )}
          {contact.phone && (
            <div className="flex items-center gap-3 bg-white rounded-lg border border-beige-200 p-4">
              <Package className="w-5 h-5 text-forest-700" />
              <div>
                <p className="text-sm text-inkSoft">Téléphone</p>
                <a href={`tel:${contact.phone}`} className="font-medium text-ink hover:text-forest-700">{contact.phone}</a>
              </div>
            </div>
          )}
          {contact.street && (
            <div className="flex items-center gap-3 bg-white rounded-lg border border-beige-200 p-4">
              <MapPin className="w-5 h-5 text-forest-700" />
              <div>
                <p className="text-sm text-inkSoft">Adresse</p>
                <p className="font-medium text-ink">{contact.street}</p>
                {(contact.plz || contact.city) && (
                  <p className="font-medium text-ink">{contact.plz} {contact.city}</p>
                )}
              </div>
            </div>
          )}
          {contact.hours && (
            <div className="flex items-center gap-3 bg-white rounded-lg border border-beige-200 p-4">
              <Clock className="w-5 h-5 text-forest-700" />
              <div>
                <p className="text-sm text-inkSoft">Disponibilité</p>
                <p className="font-medium text-ink whitespace-pre-line">{contact.hours}</p>
              </div>
            </div>
          )}
        </div>

        <div className="bg-white rounded-lg border border-beige-200 p-6">
          {sent ? (
            <div className="text-center py-10">
              <CheckCircle2 className="w-12 h-12 text-success mx-auto" />
              <h2 className="mt-4 font-display text-2xl text-ink">Message envoyé</h2>
              <p className="mt-2 text-inkSoft">Nous vous répondrons dès que possible.</p>
            </div>
          ) : (
            <form onSubmit={submit} className="space-y-4">
              <label className="block">
                <span className="text-sm text-inkSoft">Nom</span>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="mt-1 w-full border border-beige-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-forest-500"
                />
              </label>
              <label className="block">
                <span className="text-sm text-inkSoft">E-mail</span>
                <input
                  required
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="mt-1 w-full border border-beige-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-forest-500"
                />
              </label>
              <label className="block">
                <span className="text-sm text-inkSoft">Message</span>
                <textarea
                  required
                  rows={5}
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  className="mt-1 w-full border border-beige-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-forest-500"
                />
              </label>
              {error && <p className="text-sm text-error">{error}</p>}
              <button
                type="submit"
                disabled={sending}
                className="w-full bg-forest-700 text-white px-6 py-3 rounded-lg font-semibold hover:bg-forest-600 transition-colors disabled:opacity-60"
              >
                {sending ? 'Envoi en cours…' : 'Envoyer le message'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

/* ---------------- Delivery ---------------- */

export function DeliveryPage() {
  useEffect(() => {
    setSeoMeta({ title: 'Expédition et livraison – BrennHolz MainRhön eGbR' });
  }, []);

  return (
    <article className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
      <h1 className="font-display text-4xl text-ink">Expédition et livraison</h1>
      <h2 className="font-display text-2xl text-ink mt-8">
        Votre bois de chauffage livré directement à domicile
      </h2>
      <p className="mt-4 text-inkSoft leading-relaxed">
        BrennHolz MainRhön eGbR vous propose un service de livraison fiable et pratique pour vos
        commandes de bois de chauffage.
      </p>
      <p className="mt-4 text-inkSoft leading-relaxed">
        Nous mettons tout en œuvre pour assurer une livraison soignée et dans les meilleures
        conditions, afin que vous puissiez profiter de votre bois de chauffage en toute tranquillité.
      </p>

      <section className="mt-10">
        <h2 className="font-display text-2xl text-ink">Délais de livraison</h2>
        <p className="mt-3 text-inkSoft leading-relaxed">
          La préparation de votre commande commence après confirmation de votre paiement.
        </p>
        <p className="mt-3 text-inkSoft leading-relaxed">
          Les délais de livraison dépendent de la disponibilité du bois, de la quantité commandée et
          de votre lieu de livraison.
        </p>
        <p className="mt-3 text-inkSoft leading-relaxed">
          En cas de forte demande ou de circonstances exceptionnelles, les délais peuvent être
          prolongés. Vous serez informé dans les meilleurs délais.
        </p>
      </section>

      <section className="mt-10">
        <h2 className="font-display text-2xl text-ink">Frais de livraison</h2>
        <p className="mt-3 text-inkSoft leading-relaxed">
          Les frais de livraison sont déterminés en fonction de votre adresse et de la quantité
          commandée. Les éventuels frais supplémentaires vous seront communiqués avant la validation
          définitive de votre commande.
        </p>
      </section>

      <section className="mt-10">
        <h2 className="font-display text-2xl text-ink">Avis de livraison</h2>
        <p className="mt-3 text-inkSoft leading-relaxed">
          Nous vous informons de la livraison à venir afin de convenir des meilleures conditions de
          réception de votre commande.
        </p>
      </section>

      <section className="mt-10">
        <h2 className="font-display text-2xl text-ink">Réception de votre commande</h2>
        <p className="mt-3 text-inkSoft leading-relaxed">
          À la réception, nous vous invitons à vérifier l’état de votre marchandise. Si vous
          constatez un dommage apparent lié au transport, veuillez nous le signaler dans les
          meilleurs délais afin que nous puissions examiner votre réclamation.
        </p>
      </section>

      <section className="mt-10">
        <h2 className="font-display text-2xl text-ink">Contact</h2>
        <p className="mt-3 text-inkSoft leading-relaxed">
          Pour toute question concernant votre livraison, contactez-nous :
        </p>
        <dl className="mt-4 space-y-3 text-inkSoft">
          <div>
            <dt className="inline font-semibold text-ink">Téléphone : </dt>
            <dd className="inline">
              <a href="tel:+447451293775" className="hover:text-forest-700">
                +44 7451 293775
              </a>
            </dd>
          </div>
          <div>
            <dt className="inline font-semibold text-ink">E-mail : </dt>
            <dd className="inline">
              <a href="mailto:brennholzmainrhön@gmail.pro" className="hover:text-forest-700">
                brennholzmainrhön@gmail.pro
              </a>
            </dd>
          </div>
        </dl>
      </section>
    </article>
  );
}
