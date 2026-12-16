import { useEffect } from 'react';
import { setSeoMeta } from '@/lib/seo';

const VALUES = [
  {
    title: 'Qualité',
    text: 'Nous accordons une attention particulière à la qualité du bois de chauffage proposé.',
  },
  {
    title: 'Fiabilité',
    text: 'Nous mettons tout en œuvre pour assurer un service sérieux et des livraisons organisées.',
  },
  {
    title: 'Satisfaction client',
    text: 'La confiance et la satisfaction de nos clients sont au cœur de nos priorités.',
  },
  {
    title: 'Proximité',
    text: 'Nous privilégions une relation directe et transparente avec nos clients.',
  },
];

export function AboutPage() {
  useEffect(() => {
    setSeoMeta({ title: 'Qui sommes-nous ? – BrennHolz MainRhön eGbR' });
  }, []);

  return (
    <article className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
      <h1 className="font-display text-4xl text-ink">Qui sommes-nous ?</h1>
      <h2 className="font-display text-2xl text-ink mt-8">
        BrennHolz MainRhön eGbR – Votre partenaire de confiance pour le bois de chauffage
      </h2>
      <p className="mt-4 text-inkSoft leading-relaxed">
        Bienvenue chez <strong className="text-ink">BrennHolz MainRhön eGbR</strong>, votre spécialiste
        du bois de chauffage situé à Üchtelhausen, en Bavière, en Allemagne.
      </p>
      <p className="mt-4 text-inkSoft leading-relaxed">
        Nous sommes une entreprise spécialisée dans la vente de bois de chauffage, avec pour objectif
        de proposer à nos clients des produits adaptés à leurs besoins pour chauffer leur maison et
        profiter d’une chaleur agréable et naturelle.
      </p>

      <section className="mt-10">
        <h2 className="font-display text-2xl text-ink">Notre engagement</h2>
        <p className="mt-3 text-inkSoft leading-relaxed">
          Chez BrennHolz MainRhön eGbR, nous accordons une grande importance à la qualité de nos
          produits, à la satisfaction de nos clients et à la fiabilité de notre service.
        </p>
        <p className="mt-3 text-inkSoft leading-relaxed">
          Nous souhaitons rendre l’achat de bois de chauffage simple et accessible, en proposant un
          accompagnement sérieux, une communication transparente et un service adapté aux besoins de
          chacun.
        </p>
      </section>

      <section className="mt-10">
        <h2 className="font-display text-2xl text-ink">Nos valeurs</h2>
        <ul className="mt-4 space-y-3">
          {VALUES.map(({ title, text }) => (
            <li key={title} className="text-inkSoft leading-relaxed">
              <strong className="text-ink">{title} :</strong> {text}
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-10">
        <h2 className="font-display text-2xl text-ink">Une entreprise à votre écoute</h2>
        <p className="mt-3 text-inkSoft leading-relaxed">
          Dirigée par ses associés Andreas Kuhn et Janine Kuhn, BrennHolz MainRhön eGbR s’engage à
          accompagner ses clients dans leurs achats de bois de chauffage.
        </p>
        <p className="mt-3 text-inkSoft leading-relaxed">
          Que vous souhaitiez préparer votre approvisionnement pour l’hiver ou répondre à vos besoins
          réguliers en chauffage, nous sommes à votre disposition.
        </p>
      </section>

      <section className="mt-10">
        <h2 className="font-display text-2xl text-ink">Contact</h2>
        <dl className="mt-4 space-y-3 text-inkSoft">
          <div>
            <dt className="inline font-semibold text-ink">Téléphone : </dt>
            <dd className="inline">
              <a href="tel:+447451293775" className="hover:text-forest-700">
                +44 7451 293775
              </a>
            </dd>
          </div>
          <div>
            <dt className="inline font-semibold text-ink">E-mail : </dt>
            <dd className="inline">
              <a href="mailto:brennholzmainrhön@gmail.pro" className="hover:text-forest-700">
                brennholzmainrhön@gmail.pro
              </a>
            </dd>
          </div>
        </dl>
      </section>

      <p className="mt-10 font-semibold text-forest-700">
        BrennHolz MainRhön eGbR – La chaleur du bois, la confiance en plus.
      </p>
      <p className="mt-3 text-inkSoft">Nous vous remercions de votre confiance !</p>
    </article>
  );
}
