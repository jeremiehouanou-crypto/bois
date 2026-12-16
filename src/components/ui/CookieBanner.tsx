import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Cookie } from 'lucide-react';

const STORAGE_KEY = 'holzkraft-cookie-consent';

export type CookieConsent = 'accepted' | 'rejected';

export function getCookieConsent(): CookieConsent | null {
  try {
    return localStorage.getItem(STORAGE_KEY) as CookieConsent | null;
  } catch {
    return null;
  }
}

export function CookieBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    setVisible(!getCookieConsent());
    const handler = () => setVisible(!getCookieConsent());
    window.addEventListener('holzkraft:cookie-settings', handler);
    return () => window.removeEventListener('holzkraft:cookie-settings', handler);
  }, []);

  if (!visible) return null;

  const decide = (value: CookieConsent) => {
    try {
      localStorage.setItem(STORAGE_KEY, value);
      window.dispatchEvent(new Event('holzkraft:cookie-settings'));
    } catch {
      // storage unavailable – banner just stays for this session
    }
    setVisible(false);
  };

  return (
    <div
      role="dialog"
      aria-label="Paramètres des cookies"
      className="fixed bottom-0 inset-x-0 z-50 bg-forest-700 text-beige-100 shadow-lg"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-start sm:items-center gap-4">
        <Cookie className="w-6 h-6 shrink-0 hidden sm:block" />
        <p className="text-sm flex-1">
          Nous utilisons des cookies pour faire fonctionner et améliorer notre boutique. Pour en savoir plus, consultez notre <Link to="/datenschutz" className="underline hover:text-white">politique de confidentialité</Link> et{' '}
          <Link to="/cookie-einstellungen" className="underline hover:text-white">vos paramètres des cookies</Link>.
        </p>
        <div className="flex gap-3 shrink-0">
          <button
            onClick={() => decide('rejected')}
            className="px-4 py-2 rounded-lg text-sm font-medium border border-beige-200/50 hover:bg-forest-600 transition-colors"
          >
            Refuser
          </button>
          <button
            onClick={() => decide('accepted')}
            className="px-4 py-2 rounded-lg text-sm font-medium bg-beige-200 text-forest-700 font-semibold hover:bg-beige-300 transition-colors"
          >
            Accepter
          </button>
        </div>
      </div>
    </div>
  );
}
