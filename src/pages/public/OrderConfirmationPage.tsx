import { useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { setSeoMeta } from '@/lib/seo';
import { MailCheck } from 'lucide-react';

export function OrderConfirmationPage() {
  const [params] = useSearchParams();
  const orderNumber = params.get('nr');

  useEffect(() => {
    setSeoMeta({ title: 'Merci pour votre commande – Bois de chauffage' });
  }, []);

  return (
    <div className="max-w-2xl mx-auto px-4 py-16 text-center">
      <span className="inline-flex w-16 h-16 rounded-full bg-beige-100 items-center justify-center">
        <MailCheck className="w-8 h-8 text-forest-700" />
      </span>
      <h1 className="font-display text-4xl text-ink mt-6">Merci !</h1>
      {orderNumber && <p className="mt-2 text-inkSoft">Votre numéro de commande : {orderNumber}</p>}
      <p className="mt-4 text-ink leading-relaxed">
        Veuillez vérifier votre boîte e-mail pour finaliser votre commande. Vous y trouverez un
        lien personnel vous permettant de confirmer votre commande.
      </p>
      <p className="mt-2 text-sm text-inkSoft">
        Le lien est valable 48 heures. Veuillez également vérifier votre dossier spam.
      </p>
      <Link
        to="/"
        className="inline-block mt-8 bg-forest-700 text-white px-6 py-3 rounded-lg font-semibold hover:bg-forest-600 transition-colors"
      >
        Retour à l’accueil
      </Link>
    </div>
  );
}
