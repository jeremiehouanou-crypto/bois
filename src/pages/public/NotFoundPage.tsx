import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { setSeoMeta } from '@/lib/seo';
import { CircleHelp } from 'lucide-react';

export function NotFoundPage() {
  useEffect(() => {
    setSeoMeta({ title: 'Page introuvable – Bois de chauffage' });
  }, []);

  return (
    <div className="max-w-2xl mx-auto px-4 py-24 text-center">
      <CircleHelp className="w-14 h-14 text-beige-400 mx-auto" />
      <h1 className="font-display text-4xl text-ink mt-6">Page introuvable</h1>
      <p className="mt-3 text-inkSoft">
        La page demandée n’existe pas. Peut-être trouverez-vous ici la suite :
      </p>
      <div className="mt-8 flex justify-center gap-3">
        <Link to="/" className="bg-forest-700 text-white px-6 py-3 rounded-lg font-semibold hover:bg-forest-600 transition-colors">
          Accueil
        </Link>
        <Link to="/brennholz" className="border border-beige-300 text-ink px-6 py-3 rounded-lg font-medium hover:bg-beige-100 transition-colors">
          Assortiment
        </Link>
      </div>
    </div>
  );
}
