import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ProductCard } from '@/components/shop/ProductCard';
import { EmptyState } from '@/components/ui/EmptyState';
import { setSeoMeta, setJsonLd, organizationJsonLd } from '@/lib/seo';
import type { Product } from '@/types';
import {
  Truck,
  Flame,
  ClipboardCheck,
  ShieldCheck,
  TreePine,
  PackageSearch,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';

const HERO_SLIDES = [
  { src: '/home-firewood-stock-1.jpg', alt: 'Palettes de bois de chauffage en stock, en extérieur' },
  { src: '/home-firewood-stock-2.jpg', alt: 'Bûches de chauffage rangées dans des caisses en bois' },
  { src: '/home-firewood-stock-3.jpg', alt: 'Stock de bois en bûches empilé dans un dépôt' },
];

interface HomePageProps {
  products: Product[];
}

const REASSURANCE = [
  { icon: Truck, title: 'Livraison dans toute la Belgique', text: 'Directement chez vous ou sur votre chantier.' },
  { icon: Flame, title: 'Séché, prêt pour le feu', text: 'Une qualité qui brûle immédiatement.' },
  { icon: ClipboardCheck, title: 'Commande simple', text: 'Sans compte – en quelques étapes.' },
  { icon: ShieldCheck, title: 'Paiement sécurisé', text: 'Confirmation protégée par e-mail.' },
];

export function HomePage({ products }: HomePageProps) {
  const [activeSlide, setActiveSlide] = useState(0);

  useEffect(() => {
    setSeoMeta({
      title: 'Bois de chauffage – du bois de chauffage de qualité. Directement chez vous.',
      description:
        'Achetez du bois de chauffage et du bois de cheminée – simple, sans compte, livré directement. Commandez dès maintenant.',
    });
    setJsonLd(organizationJsonLd('Bois de chauffage', window.location.origin));
    return () => setJsonLd(null);
  }, []);

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setActiveSlide((current) => (current + 1) % HERO_SLIDES.length);
    }, 6000);

    return () => window.clearInterval(intervalId);
  }, []);

  const featured = products.filter((p) => p.is_featured).slice(0, 4);
  const shown = featured.length > 0 ? featured : products.slice(0, 4);
  const showPreviousSlide = () =>
    setActiveSlide((current) => (current - 1 + HERO_SLIDES.length) % HERO_SLIDES.length);
  const showNextSlide = () =>
    setActiveSlide((current) => (current + 1) % HERO_SLIDES.length);

  return (
    <div>
      {/* Hero */}
      <section
        className="relative bg-forest-700 text-white"
        aria-label="Photos de notre stock de bois"
        aria-roledescription="carrousel"
      >
        <img
          src={HERO_SLIDES[activeSlide].src}
          alt={HERO_SLIDES[activeSlide].alt}
          className="absolute inset-0 w-full h-full object-cover opacity-35"
          fetchPriority="high"
        />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 md:py-32">
          <div className="max-w-2xl animate-fade-up">
            <p className="text-sm font-medium tracking-widest uppercase text-beige-200">
              Votre bois. Votre chaleur. Directement chez vous.
            </p>
            <h1 className="font-display text-4xl md:text-5xl leading-tight mt-3">
              Bois de chauffage de qualité. Directement chez vous.
            </h1>
            <p className="mt-4 text-beige-100/90 text-lg">
      Un bon bois réchauffe la maison. Commandez sans compte – nous livrons partout en Belgique.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                to="/brennholz"
                className="bg-beige-200 text-forest-700 px-6 py-3 rounded-lg font-semibold hover:bg-beige-300 transition-colors"
              >
                Commander du bois de chauffage
              </Link>
              <Link
                to="/lieferung"
                className="border border-beige-200/60 text-white px-6 py-3 rounded-lg font-medium hover:bg-forest-600 transition-colors"
              >
                Découvrir la livraison
              </Link>
            </div>
            <div className="mt-7 flex items-center gap-3" aria-label="Commandes du carrousel">
              <button
                type="button"
                onClick={showPreviousSlide}
                aria-label="Photo précédente"
                className="w-10 h-10 rounded-full border border-white/60 flex items-center justify-center hover:bg-white/15 transition-colors"
              >
                <ChevronLeft className="w-5 h-5" aria-hidden="true" />
              </button>
              <div className="flex items-center gap-2">
                {HERO_SLIDES.map((slide, index) => (
                  <button
                    key={slide.src}
                    type="button"
                    onClick={() => setActiveSlide(index)}
                    aria-label={`Afficher la photo ${index + 1}`}
                    aria-current={index === activeSlide ? 'true' : undefined}
                    className={`h-2.5 rounded-full transition-all ${
                      index === activeSlide ? 'w-7 bg-white' : 'w-2.5 bg-white/60 hover:bg-white/90'
                    }`}
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={showNextSlide}
                aria-label="Photo suivante"
                className="w-10 h-10 rounded-full border border-white/60 flex items-center justify-center hover:bg-white/15 transition-colors"
              >
                <ChevronRight className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Reassurance */}
      <section className="border-b border-beige-200 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
            {REASSURANCE.map(({ icon: Icon, title, text }) => (
              <div key={title} className="flex items-start gap-3">
                <span className="w-10 h-10 rounded-lg bg-beige-100 flex items-center justify-center shrink-0">
                  <Icon className="w-5 h-5 text-forest-700" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-ink">{title}</p>
                  <p className="text-xs text-inkSoft mt-0.5">{text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Products */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="flex items-end justify-between mb-8">
          <div>
            <h2 className="font-display text-3xl text-ink">Notre assortiment</h2>
            <p className="mt-1 text-inkSoft">Sélection de produits disponibles en entrepôt.</p>
          </div>
          {products.length > 0 && (
            <Link to="/brennholz" className="text-sm font-medium text-forest-700 hover:text-forest-600">
              Tout voir
            </Link>
          )}
        </div>

        {products.length === 0 ? (
          <EmptyState
            icon={<TreePine className="w-12 h-12" strokeWidth={1.5} />}
            title="Notre boutique ouvre bientôt"
            text="Nous préparons l'assortiment. Revenez nous voir dans quelques jours ou abonnez-vous à la newsletter pour être informé."
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {shown.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </section>

      {/* Delivery */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-10 items-center">
          <img
            src="/section-delivery.webp"
            alt="Camion chargé de bois de chauffage"
            loading="lazy"
            className="rounded-lg w-full aspect-[4/3] object-cover"
          />
          <div>
            <h2 className="font-display text-3xl text-ink">Une livraison pensée pour vous</h2>
            <p className="mt-3 text-inkSoft leading-relaxed">
              Nous livrons votre bois de chauffage sur palettes directement chez vous. Le délai de
              livraison dépend de votre code postal – retrouvez les conditions détaillées sur notre
              page livraison.
            </p>
            <ul className="mt-5 space-y-2 text-sm text-ink">
              <li className="flex items-center gap-2">
                <Truck className="w-4 h-4 text-forest-700" /> Zones par pays et frais de
                livraison équitables
              </li>
              <li className="flex items-center gap-2">
                <PackageSearch className="w-4 h-4 text-forest-700" /> Suivi de colis pour chaque
                commande
              </li>
            </ul>
            <div className="mt-6 flex gap-3">
              <Link
                to="/lieferung"
                className="bg-forest-700 text-white px-5 py-2.5 rounded-lg text-sm font-semibold hover:bg-forest-600 transition-colors"
              >
                Aller à la livraison
              </Link>
              <Link
                to="/sendungsverfolgung"
                className="border border-beige-300 text-ink px-5 py-2.5 rounded-lg text-sm font-medium hover:bg-beige-100 transition-colors"
              >
                Suivre ma commande
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
