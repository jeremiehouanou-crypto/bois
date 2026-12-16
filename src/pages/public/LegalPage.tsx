import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { setSeoMeta } from '@/lib/seo';

const OWNER_PLACEHOLDER = '[À COMPLÉTER PAR LE TITULAIRE]';

interface LegalSection {
  heading: string;
  body?: string;
}

interface LegalPageDef {
  title: string;
  intro?: string;
  sections: LegalSection[];
}

export const LEGAL_PAGES: Record<string, LegalPageDef> = {
  impressum: {
    title: 'Mentions légales',
    sections: [
      {
        heading: 'Informations sur l’entreprise',
        body: `BrennHolz MainRhön eGbR
Forme juridique : Eingetragene Gesellschaft bürgerlichen Rechts (eGbR)
Statut : Active

Adresse du siège social :
Hesselbacher Straße 16
97532 Üchtelhausen OT Hoppachshof
Bavière, Allemagne

Numéro d’enregistrement / EUID : DED4608V.GsR200

Dirigeants / Associés :
Andreas Kuhn
Janine Kuhn

Activité : Vente de bois de chauffage (Brennholz).`,
      },
      {
        heading: 'Contact',
        body: `Téléphone : +44 7451 293775
Adresse e-mail : brennholzmainrhön@gmail.pro
Site Internet : BrennHolz MainRhön eGbR.com`,
      },
      {
        heading: 'Représentation de l’entreprise',
        body: 'BrennHolz MainRhön eGbR est représentée par ses associés :\nAndreas Kuhn et Janine Kuhn.',
      },
      {
        heading: 'Responsable du contenu',
        body: `BrennHolz MainRhön eGbR

Hesselbacher Straße 16
97532 Üchtelhausen OT Hoppachshof
Bavière, Allemagne

E-mail : brennholzmainrhön@gmail.pro
Téléphone : +44 7451 293775`,
      },
    ],
  },
  datenschutz: {
    title: 'Confidentialité',
    sections: [
      { heading: '1. Responsable du traitement' },
      { heading: '2. Collecte et stockage des données personnelles' },
      { heading: '3. Finalité du traitement' },
      { heading: '4. Bases légales' },
      { heading: '5. Cookies et stockage local' },
      { heading: '6. Traitement des commandes' },
      { heading: '7. Newsletter (double opt-in)' },
      { heading: '8. Durée de conservation' },
      { heading: '9. Vos droits' },
      { heading: '10. Sécurité des données' },
    ],
  },
  agb: {
    title: 'Conditions générales de vente',
    sections: [
      { heading: '1. Champ d’application' },
      { heading: '2. Conclusion du contrat' },
      { heading: '3. Prix et paiement' },
      { heading: '4. Livraison' },
      { heading: '5. Réserve de propriété' },
      { heading: '6. Responsabilité pour vices' },
      { heading: '7. Dispositions finales' },
    ],
  },
  widerruf: {
    title: 'Retours et remboursements',
    sections: [
      {
        heading: 'Droit de rétractation',
        body: `Conformément à la réglementation allemande et européenne applicable, les consommateurs disposent d’un délai légal de 14 jours pour exercer leur droit de rétractation, sans avoir à justifier de motif.

Ce délai court à compter du jour où le consommateur, ou un tiers désigné par lui, prend physiquement possession des marchandises.

Pour exercer ce droit, il suffit d’adresser une déclaration claire et sans équivoque par courrier ou par e-mail à BrennHolz MainRhön eGbR.`,
      },
      {
        heading: 'Retour des marchandises',
        body: `Après notification de votre décision de rétractation, nous vous communiquerons les informations nécessaires concernant la procédure de retour.

Les marchandises doivent être retournées dans les meilleurs délais, conformément aux dispositions légales applicables.

Les frais directs de retour sont à la charge du client, sauf disposition légale contraire ou accord particulier.

En cas de marchandises endommagées ou défectueuses, veuillez contacter notre service client afin de trouver une solution adaptée.`,
      },
      {
        heading: 'Remboursement',
        body: `En cas de rétractation valable, BrennHolz MainRhön eGbR rembourse les paiements reçus, y compris les frais de livraison standard, conformément à la réglementation applicable.

Le remboursement est effectué au moyen du même mode de paiement que celui utilisé lors de la commande, sauf accord contraire.

Nous pouvons différer le remboursement jusqu’à réception des marchandises retournées ou jusqu’à ce que vous fournissiez une preuve de leur expédition, la date retenue étant celle du premier de ces faits.`,
      },
      {
        heading: 'Marchandises endommagées ou défectueuses',
        body: `Si votre commande arrive endommagée ou présente un défaut, veuillez contacter notre service client dans les meilleurs délais.

BrennHolz MainRhön eGbR examinera votre demande et vous proposera une solution conformément aux droits légaux applicables.`,
      },
      {
        heading: 'Contact',
        body: `BrennHolz MainRhön eGbR

Hesselbacher Straße 16
97532 Üchtelhausen OT Hoppachshof
Bavière, Allemagne

Téléphone : +44 7451 293775

E-mail : brennholzmainrhön@gmail.pro`,
      },
    ],
  },
  versandbedingungen: {
    title: 'Conditions de livraison',
    sections: [
      { heading: 'Zones de livraison' },
      { heading: 'Frais de livraison' },
      { heading: 'Délais de livraison' },
      { heading: 'Remise de la marchandise' },
    ],
  },
  zahlungsbedingungen: {
    title: 'Conditions de paiement',
    sections: [
      {
        heading: 'Moyens de paiement disponibles',
        body: `Le paiement sur la boutique BrennHolz MainRhön eGbR s’effectue exclusivement par virement bancaire anticipé. Aucun autre mode de paiement n’est actuellement proposé au moment de la commande.`,
      },
      {
        heading: 'Virement bancaire',
        body: `Le virement bancaire permet de régler votre commande directement depuis votre compte bancaire.

Veuillez effectuer le paiement sur les coordonnées bancaires qui vous seront communiquées lors de la confirmation de votre commande.

Votre commande sera préparée et expédiée après réception et confirmation du paiement.

Après avoir effectué votre virement, vous pouvez nous transmettre une preuve de paiement par e-mail afin de faciliter le suivi de votre commande.

Adresse e-mail : brennholzmainrhön@gmail.pro`,
      },
      {
        heading: 'Avantages du virement bancaire',
        body: `• Traitement transparent des paiements.
• Aucun frais supplémentaire facturé par notre boutique pour ce mode de paiement.
• Adapté aux clients particuliers et professionnels.
• Suivi clair des transactions.

Veuillez noter que les délais de traitement des virements peuvent varier selon votre établissement bancaire.`,
      },
      {
        heading: 'Sécurité de vos paiements',
        body: `La protection de vos données personnelles et de vos informations de paiement est importante pour BrennHolz MainRhön eGbR.

Nous vous recommandons de vérifier attentivement les coordonnées bancaires et le montant avant chaque virement.`,
      },
      {
        heading: 'Des questions concernant votre paiement ?',
        body: `Notre service client reste à votre disposition pour répondre à vos questions concernant les factures, les paiements et vos commandes.

BrennHolz MainRhön eGbR

Téléphone : +44 7451 293775

E-mail : brennholzmainrhön@gmail.pro`,
      },
    ],
  },
  'cookie-einstellungen': {
    title: 'Paramètres des cookies',
    sections: [
      { heading: 'Qu’est-ce qu’un cookie ?' },
      { heading: 'Quels cookies utilisons-nous ?' },
      { heading: 'Modifier vos paramètres' },
    ],
  },
};

export function LegalPage({ page }: { page: string }) {
  const def = LEGAL_PAGES[page];

  useEffect(() => {
    setSeoMeta({ title: def ? `${def.title} – Bois de chauffage` : 'Bois de chauffage' });
  }, [def]);

  if (!def) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <h1 className="font-display text-4xl text-ink">Page introuvable</h1>
        <Link to="/" className="mt-4 inline-block text-forest-700 underline">Retour à l’accueil</Link>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-16">
      <h1 className="font-display text-4xl text-ink">{def.title}</h1>
      {def.intro && <p className="mt-3 text-inkSoft">{def.intro}</p>}
      <div className="mt-8 space-y-8">
        {def.sections.map((s) => (
          <section key={s.heading}>
            <h2 className="font-display text-xl text-ink">{s.heading}</h2>
            <p className="mt-2 text-inkSoft leading-relaxed whitespace-pre-line bg-beige-100 rounded-lg border border-beige-200 px-4 py-3">
              {s.body ?? OWNER_PLACEHOLDER}
            </p>
          </section>
        ))}
      </div>
      {def.sections.some((section) => !section.body) && (
        <p className="mt-10 text-xs text-inkSoft">
          Stand : {new Date().toLocaleDateString('fr-FR')} · À compléter par le titulaire.
        </p>
      )}
    </div>
  );
}

export function NotFoundPage() {
  useEffect(() => {
    setSeoMeta({ title: 'Page introuvable – Bois de chauffage' });
  }, []);

  return (
    <div className="max-w-2xl mx-auto px-4 py-24 text-center">
      <p className="font-display text-7xl text-beige-400">404</p>
      <h1 className="mt-4 font-display text-4xl text-ink">Page introuvable</h1>
      <p className="mt-3 text-inkSoft">
        Cette page n’existe malheureusement pas. Vous trouverez peut-être votre bonheur ici :
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link to="/" className="bg-forest-700 text-white px-6 py-3 rounded-lg font-semibold hover:bg-forest-600 transition-colors">
          Accueil
        </Link>
        <Link to="/brennholz" className="border border-forest-700 text-forest-700 px-6 py-3 rounded-lg font-semibold hover:bg-forest-50 transition-colors">
          Boutique
        </Link>
        <Link to="/kontakt" className="border border-beige-300 text-ink px-6 py-3 rounded-lg font-semibold hover:bg-beige-100 transition-colors">
          Contact
        </Link>
      </div>
    </div>
  );
}
