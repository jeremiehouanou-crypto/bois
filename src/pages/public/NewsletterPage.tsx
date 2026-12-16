import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { NewsletterSignupCard } from '@/components/ui/NewsletterSignup';
import { supabase } from '@/lib/supabase';
import { setSeoMeta } from '@/lib/seo';
import { CheckCircle2, CircleX, Tag } from 'lucide-react';

type ConfirmState =
  | { kind: 'loading' }
  | { kind: 'confirmed'; code: string | null }
  | { kind: 'invalid' }
  | { kind: 'unsubscribed' };

export function NewsletterPage() {
  const [params] = useSearchParams();
  const confirmToken = params.get('confirm');
  const unsubscribeToken = params.get('unsubscribe');
  const [state, setState] = useState<ConfirmState | null>(
    confirmToken || unsubscribeToken ? { kind: 'loading' } : null
  );

  useEffect(() => {
    setSeoMeta({ title: 'Newsletter – Bois de chauffage' });
  }, []);

  useEffect(() => {
    let active = true;
    async function run() {
      try {
        if (confirmToken) {
          const { data } = await supabase.rpc('newsletter_confirm', { p_raw_token: confirmToken });
          if (!active) return;
          if (data && data.status === 'confirmed') {
            setState({ kind: 'confirmed', code: data.code ?? null });
          } else {
            setState({ kind: 'invalid' });
          }
        } else if (unsubscribeToken) {
          const { data } = await supabase.rpc('newsletter_unsubscribe', {
            p_raw_token: unsubscribeToken,
          });
          if (!active) return;
          setState({ kind: data ? 'unsubscribed' : 'invalid' });
        }
      } catch {
        if (active) setState({ kind: 'invalid' });
      }
    }
    run();
    return () => {
      active = false;
    };
  }, [confirmToken, unsubscribeToken]);

  if (confirmToken || unsubscribeToken) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        {state?.kind === 'loading' && <p className="text-inkSoft">Traitement en cours…</p>}
        {state?.kind === 'confirmed' && (
          <>
            <CheckCircle2 className="w-14 h-14 text-success mx-auto" />
            <h1 className="font-display text-3xl text-ink mt-6">Newsletter confirmé</h1>
            <p className="mt-3 text-inkSoft">
              Merci ! Votre inscription est finalisée.
            </p>
            {state.code && (
              <div className="mt-6 bg-beige-100 rounded-lg border border-beige-200 p-6 inline-flex flex-col items-center">
                <Tag className="w-6 h-6 text-forest-700" />
                <p className="mt-2 text-sm text-inkSoft">Votre code promo personnel :</p>
                <p className="mt-1 font-mono text-2xl font-bold text-forest-700 tracking-wider">
                  {state.code}
                </p>
                <p className="mt-2 text-xs text-inkSoft">
                  10 % sur votre première commande. À utiliser dans le panier.
                </p>
              </div>
            )}
          </>
        )}
        {state?.kind === 'unsubscribed' && (
          <>
            <CheckCircle2 className="w-14 h-14 text-success mx-auto" />
            <h1 className="font-display text-3xl text-ink mt-6">Désinscription effectuée</h1>
            <p className="mt-3 text-inkSoft">
              Vous ne recevrez plus de newsletter de notre part.
            </p>
          </>
        )}
        {state?.kind === 'invalid' && (
          <>
            <CircleX className="w-14 h-14 text-error mx-auto" />
            <h1 className="font-display text-3xl text-ink mt-6">Lien invalide</h1>
            <p className="mt-3 text-inkSoft">
              Ce lien est invalide ou a déjà été utilisé.
            </p>
          </>
        )}
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-12">
      <h1 className="font-display text-4xl text-ink">Newsletter</h1>
      <p className="mt-2 text-inkSoft mb-8">
        Soyez les premiers informés des nouveaux assortiments et offres.
      </p>
      <NewsletterSignupCard />
    </div>
  );
}
