import { useEffect, useRef, useState } from 'react';
import { Mail, X } from 'lucide-react';
import { useSettings } from '@/features/settings/SettingsContext';

const DISMISS_KEY = 'holzkraft-newsletter-dismissed';

export function NewsletterPopup() {
  const settings = useSettings();
  const config = settings.newsletter_popup ?? {};
  const [open, setOpen] = useState(false);
  const [dismissed, setDismissed] = useState(true);
  const exitIntentFired = useRef(false);

  useEffect(() => {
    let stored: string | null = null;
    try {
      stored = localStorage.getItem(DISMISS_KEY);
    } catch {
      stored = null;
    }
    const dismissedAt = stored ? Number(stored) : null;
    if (dismissedAt && Date.now() - dismissedAt < 7 * 24 * 3600 * 1000) {
      return;
    }
    if (config.enabled === false) return;

    const delay = Math.max(5, config.delay_seconds ?? 20) * 1000;
    setDismissed(false);

    const timer = window.setTimeout(() => setOpen(true), delay);
    const onExit = (e: MouseEvent) => {
      if (e.clientY <= 0 && !exitIntentFired.current) {
        exitIntentFired.current = true;
        setOpen(true);
      }
    };
    document.addEventListener('mouseleave', onExit);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('mouseleave', onExit);
    };
  }, [config.enabled, config.delay_seconds]);

  if (dismissed) return null;

  const close = () => {
    setOpen(false);
    try {
      localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch {
      // ignore
    }
  };

  return (
    open && (
      <div
        role="dialog"
        aria-label="Inscription à la newsletter"
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/50"
      >
        <div className="relative bg-cream rounded-lg shadow-xl max-w-md w-full p-8 animate-fade-up">
          <button
            onClick={close}
            aria-label="Fermer"
            className="absolute top-3 right-3 p-1.5 rounded-lg text-inkSoft hover:bg-beige-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
          <Mail className="w-10 h-10 text-forest-700" />
          <h2 className="font-display text-2xl text-ink mt-4">
            {config.title ?? '10 % de remise sur votre première commande !'}
          </h2>
          <p className="mt-2 text-sm text-inkSoft leading-relaxed">
            {config.text ??
              'Inscrivez-vous à notre newsletter et recevez votre code de réduction personnel.'}
          </p>
          <button
            onClick={() => {
              close();
              window.location.href = '/newsletter';
            }}
            className="mt-6 w-full bg-forest-700 text-white py-3 rounded-lg font-medium hover:bg-forest-600 transition-colors"
          >
            S’inscrire maintenant
          </button>
          <button
            onClick={close}
            className="mt-2 w-full text-sm text-inkSoft hover:text-ink transition-colors py-2"
          >
            Pas maintenant
          </button>
        </div>
      </div>
    )
  );
}
