import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import { setSeoMeta } from '@/lib/seo';
import { CheckCircle2, AlertCircle, Loader2, Ticket } from 'lucide-react';

/* ---------------- Newsletter (double opt-in confirm / unsubscribe) ---------------- */

export function NewsletterPage() {
  const [params] = useSearchParams();
  const confirmToken = params.get('confirm');
  const unsubscribeToken = params.get('unsubscribe');

  const [state, setState] = useState<'idle' | 'loading' | 'confirmed' | 'unsubscribed' | 'error'>(
    confirmToken || unsubscribeToken ? 'loading' : 'idle'
  );
  const [message, setMessage] = useState('');
  const ranFor = useRef<string | null>(null);

  useEffect(() => {
    setSeoMeta({ title: 'Newsletter – Bois de chauffage' });
  }, []);

  useEffect(() => {
    const key = confirmToken ?? unsubscribeToken;
    if (!key || ranFor.current === key) return;
    ranFor.current = key;
    (async () => {
      if (confirmToken) {
        const { data, error } = await supabase.rpc('newsletter_confirm', {
          p_raw_token: confirmToken,
        });
        if (error) {
          setState('error');
          setMessage('Ce lien de confirmation est invalide ou expiré.');
          return;
        }
        const res = Array.isArray(data) ? data[0] : data;
        if (res?.status === 'confirmed' || res?.status === 'already_confirmed') {
          setState('confirmed');
          setMessage(
            res.code
              ? `Merci ! Votre code promo personnel : ${res.code} (10 % sur votre première commande).`
              : 'Merci ! Votre inscription est confirmée.'
          );
        } else {
          setState('error');
          setMessage('Ce lien de confirmation est invalide ou expiré.');
        }
      } else if (unsubscribeToken) {
        const { error } = await supabase.rpc('newsletter_unsubscribe', {
          p_raw_token: unsubscribeToken,
        });
        if (error) {
          setState('error');
          setMessage('Ce lien de désinscription est invalide ou expiré.');
        } else {
          setState('unsubscribed');
          setMessage('Vous avez été désinscrit(e) de la newsletter avec succès.');
        }
      }
    })();
  }, [confirmToken, unsubscribeToken]);

  return (
    <div className="max-w-2xl mx-auto px-4 py-20 text-center">
      {state === 'loading' && (
        <>
          <Loader2 className="w-10 h-10 text-forest-700 animate-spin mx-auto" />
          <p className="mt-4 text-inkSoft">Votre inscription est en cours de traitement…</p>
        </>
      )}

      {(state === 'confirmed' || state === 'unsubscribed') && (
        <>
          <div className="w-16 h-16 rounded-full bg-success/10 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-8 h-8 text-success" />
          </div>
          <h1 className="mt-6 font-display text-4xl text-ink">
            {state === 'confirmed' ? 'Inscription confirmée' : 'Désinscription confirmée'}
          </h1>
          <p className="mt-3 text-inkSoft">{message}</p>
          {state === 'confirmed' && (
            <div className="mt-8 bg-beige-100 rounded-lg border border-beige-200 p-6 inline-flex flex-col items-center">
              <span className="flex items-center gap-2 text-sm text-inkSoft">
                <Ticket className="w-4 h-4" /> Votre code promo
              </span>
              <span className="mt-2 font-display text-3xl tracking-wide text-forest-700">
                {(message.match(/([A-Z0-9]+) \(10 %/) ?? [])[1] ?? ''}
              </span>
            </div>
          )}
          <Link
            to="/brennholz"
            className="inline-block mt-8 bg-forest-700 text-white px-8 py-3 rounded-lg font-semibold hover:bg-forest-600 transition-colors"
          >
            Découvrir notre bois
          </Link>
        </>
      )}

      {state === 'error' && (
        <>
          <div className="w-16 h-16 rounded-full bg-error/10 flex items-center justify-center mx-auto">
            <AlertCircle className="w-8 h-8 text-error" />
          </div>
          <h1 className="mt-6 font-display text-4xl text-ink">Un petit problème est survenu</h1>
          <p className="mt-3 text-inkSoft">{message}</p>
          <Link to="/kontakt" className="inline-block mt-8 text-forest-700 font-medium underline">
            Nous contacter
          </Link>
        </>
      )}

      {state === 'idle' && (
        <>
          <h1 className="font-display text-4xl text-ink">Newsletter</h1>
          <p className="mt-3 text-inkSoft">
            Inscrivez-vous pour recevoir des offres promotionnelles et des conseils bois – avec
            double opt-in, résiliable à tout moment. Nouveau ? Après la confirmation, vous recevrez
            un code promo personnel de 10 %.
          </p>
        </>
      )}
    </div>
  );
}

/** /rabattcode landing after clicking the opt-in link: idempotent confirm, shows the code. */
export function DiscountDeliveredPage() {
  const [params] = useSearchParams();
  const token = params.get('token') ?? '';

  const [state, setState] = useState<'loading' | 'ok' | 'error'>('loading');
  const [code, setCode] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const ranFor = useRef<string | null>(null);

  useEffect(() => {
    setSeoMeta({ title: 'Votre code promo – Bois de chauffage' });
  }, []);

  useEffect(() => {
    if (!token || ranFor.current === token) return;
    ranFor.current = token;
    (async () => {
      const { data, error } = await supabase.rpc('newsletter_confirm', { p_raw_token: token });
      if (error) {
        setState('error');
        setMessage('Ce lien est invalide ou expiré. Veuillez vous inscrire à nouveau.');
        return;
      }
      const res = Array.isArray(data) ? data[0] : data;
      if (res?.code) {
        setCode(res.code as string);
        setState('ok');
      } else {
        setState('error');
        setMessage('Ce lien est invalide ou expiré. Veuillez vous inscrire à nouveau.');
      }
    })();
  }, [token]);

  return (
    <div className="max-w-2xl mx-auto px-4 py-20 text-center">
      {state === 'loading' && (
        <>
          <Loader2 className="w-10 h-10 text-forest-700 animate-spin mx-auto" />
          <p className="mt-4 text-inkSoft">Votre code promo est en cours de préparation…</p>
        </>
      )}
      {state === 'ok' && (
        <>
          <div className="w-16 h-16 rounded-full bg-success/10 flex items-center justify-center mx-auto">
            <Ticket className="w-8 h-8 text-success" />
          </div>
          <h1 className="mt-6 font-display text-4xl text-ink">Bienvenue chez Bois de chauffage !</h1>
          <p className="mt-3 text-inkSoft">
            Votre inscription est confirmée. Voici votre code promo personnel de 10 % pour votre
            première commande :
          </p>
          <div className="mt-8 inline-block bg-forest-700 text-white rounded-lg px-10 py-6">
            <span className="font-display text-4xl tracking-widest">{code}</span>
          </div>
          <p className="mt-4 text-xs text-inkSoft">
            Bon à savoir : le code est valable une fois par ménage et peut être utilisé dans le
            panier.
          </p>
          <Link
            to="/brennholz"
            className="inline-block mt-8 bg-forest-700 text-white px-8 py-3 rounded-lg font-semibold hover:bg-forest-600 transition-colors"
          >
            Utiliser maintenant
          </Link>
        </>
      )}
      {state === 'error' && (
        <>
          <div className="w-16 h-16 rounded-full bg-error/10 flex items-center justify-center mx-auto">
            <AlertCircle className="w-8 h-8 text-error" />
          </div>
          <h1 className="mt-6 font-display text-4xl text-ink">Un petit problème est survenu</h1>
          <p className="mt-3 text-inkSoft">{message}</p>
          <Link to="/kontakt" className="inline-block mt-8 text-forest-700 font-medium underline">
            Nous contacter
          </Link>
        </>
      )}
    </div>
  );
}
