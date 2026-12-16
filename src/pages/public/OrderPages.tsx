import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import { setSeoMeta } from '@/lib/seo';
import { formatPrice } from '@/lib/utils';
import { CheckCircle2, MailCheck, AlertCircle, Loader2 } from 'lucide-react';

interface OrderInfo {
  order_number: string;
  email: string;
  total_cents: number;
  status: string;
  token_expires_at?: string;
}

/** Shown right after checkout: /bestellung/danke?nr=... */
export function OrderConfirmationPage() {
  const [params] = useSearchParams();
  const orderNumber = params.get('nr') ?? '';

  useEffect(() => {
    setSeoMeta({ title: 'Commande reçue – Bois de chauffage' });
  }, []);

  return (
    <div className="max-w-2xl mx-auto px-4 py-20 text-center">
      <div className="w-16 h-16 rounded-full bg-success/10 flex items-center justify-center mx-auto">
        <MailCheck className="w-8 h-8 text-success" />
      </div>
      <h1 className="mt-6 font-display text-4xl text-ink">Presque terminé !</h1>
      {orderNumber && (
        <p className="mt-2 text-inkSoft">
          Votre numéro de commande : <span className="font-semibold text-ink">{orderNumber}</span>
        </p>
      )}
      <div className="mt-8 bg-white rounded-lg border border-beige-200 p-8 text-left">
        <h2 className="font-display text-xl text-ink">Une dernière étape</h2>
        <p className="mt-3 text-inkSoft leading-relaxed">
          Nous vous avons envoyé un e-mail contenant un lien personnel. Ouvrez ce lien pour
          confirmer votre commande. Ce n’est qu’ensuite que votre commande deviendra définitive et
          que le stock sera réservé pour vous.
        </p>
        <ul className="mt-4 space-y-2 text-sm text-ink">
          <li className="flex gap-2"><CheckCircle2 className="w-4 h-4 text-success shrink-0 mt-0.5" /> Le lien est valable 48 heures.</li>
          <li className="flex gap-2"><CheckCircle2 className="w-4 h-4 text-success shrink-0 mt-0.5" /> Il fonctionne une seule fois et uniquement dans votre e-mail.</li>
          <li className="flex gap-2"><CheckCircle2 className="w-4 h-4 text-success shrink-0 mt-0.5" /> Veuillez également vérifier votre dossier spam.</li>
        </ul>
      </div>
      <Link
        to="/"
        className="inline-block mt-8 bg-forest-700 text-white px-8 py-3 rounded-lg font-semibold hover:bg-forest-600 transition-colors"
      >
        Retour à l’accueil
      </Link>
    </div>
  );
}

/** Finalization landing: /bestellung/bestaetigen?token=... */
export function OrderFinalizePage() {
  const [params] = useSearchParams();
  const token = params.get('token') ?? '';
  const [state, setState] = useState<'loading' | 'pending' | 'done' | 'invalid' | 'expired'>('loading');
  const [order, setOrder] = useState<OrderInfo | null>(null);

  useEffect(() => {
    setSeoMeta({ title: 'Confirmer la commande – Bois de chauffage' });
  }, []);

  useEffect(() => {
    let active = true;
    if (!token) {
      setState('invalid');
      return;
    }
    (async () => {
      const { data, error } = await supabase.rpc('get_order_by_token', { p_raw_token: token });
      if (!active) return;
      if (error || !data) {
        setState('invalid');
        return;
      }
      const info = Array.isArray(data) ? data[0] : data;
      if (info && info.status && info.status !== 'finalisiert') {
        setOrder(info as OrderInfo);
        setState('pending');
      } else if (info) {
        setOrder(info as OrderInfo);
        setState('done');
      } else {
        setState('invalid');
      }
    })();
    return () => {
      active = false;
    };
  }, [token]);

  async function confirm() {
    setState('loading');
    const { data, error } = await supabase.rpc('confirm_order_by_token', { p_raw_token: token });
    if (error || !data) {
      const msg = error?.message ?? '';
      if (msg.includes('token_expired')) setState('expired');
      else if (msg.includes('already_processed')) setState('done');
      else setState('invalid');
      return;
    }
    const info = Array.isArray(data) ? data[0] : data;
    setOrder(info as OrderInfo | null);
    setState('done');
    // Fire the confirmation e-mail + admin notification
    if (info?.order_id) {
      supabase.functions
        .invoke('order-emails', { body: { order_id: info.order_id, kind: 'confirmation' } })
        .catch(() => undefined);
    }
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-20 text-center">
      {state === 'loading' && (
        <>
          <Loader2 className="w-10 h-10 text-forest-700 animate-spin mx-auto" />
          <p className="mt-4 text-inkSoft">Votre commande est en cours de vérification…</p>
        </>
      )}

      {state === 'pending' && order && (
        <div className="bg-white rounded-lg border border-beige-200 p-8 text-left">
          <h1 className="font-display text-3xl text-ink">Confirmer la commande</h1>
          <p className="mt-3 text-inkSoft">
            Commande <span className="font-semibold text-ink">{order.order_number}</span> d’un montant de{' '}
            <span className="font-semibold text-ink">{formatPrice(order.total_cents)}</span>
          </p>
          <p className="mt-4 text-sm text-inkSoft leading-relaxed">
            En cliquant sur « Confirmer », votre commande devient définitive, le stock est
            réservé pour vous et nous commençons l’organisation de la livraison.
          </p>
          <button
            onClick={confirm}
            className="mt-6 w-full bg-forest-700 text-white px-6 py-3.5 rounded-lg font-semibold hover:bg-forest-600 transition-colors"
          >
            Confirmer
          </button>
        </div>
      )}

      {state === 'done' && (
        <>
          <div className="w-16 h-16 rounded-full bg-success/10 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-8 h-8 text-success" />
          </div>
          <h1 className="mt-6 font-display text-4xl text-ink">Commande confirmée</h1>
          <p className="mt-3 text-inkSoft">
            Merci ! Nous avons bien enregistré votre commande
            {order?.order_number ? <span className="font-semibold text-ink"> {order.order_number}</span> : null}{' '}
            et nous réservons votre stock.
          </p>
          <Link
            to="/"
            className="inline-block mt-8 bg-forest-700 text-white px-8 py-3 rounded-lg font-semibold hover:bg-forest-600 transition-colors"
          >
            Retour à l’accueil
          </Link>
        </>
      )}

      {(state === 'invalid' || state === 'expired') && (
        <>
          <div className="w-16 h-16 rounded-full bg-error/10 flex items-center justify-center mx-auto">
            <AlertCircle className="w-8 h-8 text-error" />
          </div>
          <h1 className="mt-6 font-display text-4xl text-ink">
            {state === 'expired' ? 'Lien expiré' : 'Lien invalide'}
          </h1>
          <p className="mt-3 text-inkSoft">
            {state === 'expired'
              ? 'Ce lien de confirmation a expiré après 48 heures. Veuillez nous contacter, nous vous enverrons volontiers un nouveau lien.'
              : 'Ce lien de confirmation est invalide ou a déjà été utilisé. Veuillez nous contacter si vous souhaitez confirmer votre commande.'}
          </p>
          <Link
            to="/kontakt"
            className="inline-block mt-8 bg-forest-700 text-white px-8 py-3 rounded-lg font-semibold hover:bg-forest-600 transition-colors"
          >
            Nous contacter
          </Link>
        </>
      )}
    </div>
  );
}
