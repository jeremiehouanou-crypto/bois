import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import { setSeoMeta } from '@/lib/seo';
import { CircleCheck, Loader2 } from 'lucide-react';

type Result = { ok: boolean; message: string } | null;

/**
 * Landing page for the discount-code e-mail link. The token in the URL is the
 * same token used for newsletter confirmation – confirming again is idempotent.
 */
export function DiscountDeliveredPage() {
  const [params] = useSearchParams();
  const [result, setResult] = useState<Result>(null);
  const [loading, setLoading] = useState(Boolean(params.get('token')));

  useEffect(() => {
    setSeoMeta({ title: 'Votre code promo – Bois de chauffage' });
  }, []);

  useEffect(() => {
    const token = params.get('token');
    if (!token) return;
    let active = true;
    // Reuse the confirmation flow: idempotent, returns the same personal code
    (async () => {
      try {
        const { data } = await supabase.rpc('newsletter_confirm', { p_raw_token: token });
        if (!active) return;
        if (data && data.status === 'confirmed' && data.code) {
          setResult({ ok: true, message: data.code });
        } else {
          setResult({ ok: false, message: 'Ce lien est invalide ou a déjà été utilisé.' });
        }
      } catch {
        if (active) setResult({ ok: false, message: 'Ce lien est invalide.' });
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [params]);

  if (loading) {
    return (
      <div className="py-24 text-center text-inkSoft">
        <Loader2 className="w-6 h-6 animate-spin mx-auto" />
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-16 text-center">
      <CircleCheck className="w-14 h-14 text-success mx-auto" />
      <h1 className="font-display text-3xl text-ink mt-6">Votre code promo</h1>
      {result?.ok ? (
        <p className="mt-4 font-mono text-2xl font-bold text-forest-700 tracking-wider">{result.message}</p>
      ) : (
        <p className="mt-4 text-inkSoft">{result?.message ?? 'Veuillez utiliser le lien de votre e-mail.'}</p>
      )}
      <p className="mt-4 text-sm text-inkSoft">
        Utilisez le code directement dans le panier.
      </p>
    </div>
  );
}
