import { useState, type FormEvent } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';

const DISMISS_KEY = 'holzkraft-newsletter-dismissed';

export function NewsletterSignup({ dark = false }: { dark?: boolean }) {
  const [email, setEmail] = useState('');
  const [consent, setConsent] = useState(false);
  const [status, setStatus] = useState<'idle' | 'loading' | 'sent'>('idle');
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!consent) {
      setError('Veuillez accepter de recevoir la newsletter.');
      return;
    }
    setStatus('loading');
    try {
      const { data, error: fnError } = await supabase.functions.invoke('newsletter', {
        body: { email, consent, ip: null },
      });
      if (fnError || (data && data.error)) {
        throw new Error(data?.error ?? 'Erreur lors de l’inscription.');
      }
      setStatus('sent');
      try {
        localStorage.setItem(DISMISS_KEY, String(Date.now()));
      } catch {
        // ignore
      }
    } catch (err) {
      setStatus('idle');
      setError(
        err instanceof Error && err.message !== 'Erreur lors de l’inscription.'
          ? err.message
          : 'L’inscription n’est actuellement pas possible. Veuillez réessayer plus tard.'
      );
    }
  }

  return (
    <div className={dark ? 'text-beige-100' : ''}>
      <h3 className="font-display text-xl">Newsletter – 10 % de remise à gagner</h3>
      <p className={`mt-1 text-sm ${dark ? 'text-beige-200/80' : 'text-inkSoft'}`}>
        Inscrivez-vous. Vous recevrez un e-mail de confirmation (double opt-in) puis votre code de
        réduction personnel.
      </p>
      {status === 'sent' ? (
        <div className="mt-4 flex items-start gap-2 text-success">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <p className="text-sm">
            Merci ! Veuillez vérifier votre boîte mail et cliquer sur le lien de
            confirmation pour finaliser votre inscription.
          </p>
        </div>
      ) : (
        <form onSubmit={submit} className="mt-4 space-y-3">
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Votre adresse e-mail"
              aria-label="Adresse e-mail"
              className="flex-1 rounded-lg border border-beige-300 bg-white px-4 py-2.5 text-sm text-ink placeholder:text-inkSoft/60 focus:outline-none focus:ring-2 focus:ring-forest-500"
            />
            <button
              type="submit"
              disabled={status === 'loading'}
              className="bg-forest-700 text-white px-6 py-2.5 rounded-lg text-sm font-semibold hover:bg-forest-600 transition-colors disabled:opacity-60"
            >
              {status === 'loading' ? 'Envoi en cours…' : 'S’inscrire'}
            </button>
          </div>
          <label className="flex items-start gap-2 text-xs">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              className="mt-0.5 accent-forest-700"
            />
            <span className={dark ? 'text-beige-200/80' : 'text-inkSoft'}>
              Je souhaite recevoir la newsletter et j’accepte le traitement de mon adresse e-mail.
              Désinscription possible à tout moment.
            </span>
          </label>
          {error && <p className="text-sm text-error">{error}</p>}
        </form>
      )}
    </div>
  );
}

export function NewsletterSignupCard() {
  return (
    <div className="bg-forest-700 text-beige-100 rounded-lg p-8">
      <NewsletterSignup dark />
    </div>
  );
}
