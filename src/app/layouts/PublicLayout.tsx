import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useCartStore } from '@/features/cart/cartStore';
import { SearchBar } from '@/features/search/SearchBar';
import type { Product } from '@/types';
import { Menu, X, ShoppingCart, TreePine, MessageCircle } from 'lucide-react';

interface PublicLayoutProps {
  products: Product[];
  children: React.ReactNode;
}

const NAV_ITEMS = [
  { to: '/', label: 'Accueil' },
  { to: '/brennholz', label: 'Bois de chauffage' },
  { to: '/lieferung', label: 'Livraison' },
  { to: '/kontakt', label: 'Contact' },
];

export function PublicLayout({ products, children }: PublicLayoutProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const items = useCartStore((s) => s.items);
  const cartCount = items.reduce((n, i) => n + i.quantity, 0);

  return (
    <div className="min-h-screen flex flex-col bg-cream text-ink">
      <header className="bg-cream/95 backdrop-blur border-b border-beige-200 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 gap-4">
            <Link to="/" className="flex items-center gap-2 shrink-0" aria-label="Bois de chauffage – Accueil">
              <span className="w-9 h-9 bg-forest-700 rounded-lg flex items-center justify-center">
                <TreePine className="w-5 h-5 text-beige-200" />
              </span>
              <span className="font-display text-lg font-semibold text-forest-700 leading-tight">
                Bois de chauffage
              </span>
            </Link>

            <nav className="hidden lg:flex items-center gap-6" aria-label="Navigation principale">
              {NAV_ITEMS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `text-sm font-medium transition-colors hover:text-forest-700 ${
                      isActive ? 'text-forest-700' : 'text-ink'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>

            <div className="hidden lg:block">
              <SearchBar products={products} />
            </div>

            <div className="flex items-center gap-2">
              <Link
                to="/warenkorb"
                className="relative p-2 rounded-lg hover:bg-beige-100 transition-colors"
                aria-label={`Panier, ${cartCount} article(s)`}
              >
                <ShoppingCart className="w-5 h-5 text-ink" />
                {cartCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 w-5 h-5 bg-forest-700 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                    {cartCount}
                  </span>
                )}
              </Link>
              <button
                onClick={() => setMenuOpen((o) => !o)}
                className="lg:hidden p-2 rounded-lg hover:bg-beige-100 transition-colors"
                aria-label={menuOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
                aria-expanded={menuOpen}
              >
                {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>

        {menuOpen && (
          <div className="lg:hidden border-t border-beige-200 bg-cream">
            <div className="px-4 py-4 space-y-3">
              <SearchBar products={products} />
              <nav className="flex flex-col gap-1" aria-label="Navigation mobile">
                {NAV_ITEMS.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setMenuOpen(false)}
                    className={({ isActive }) =>
                      `px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                        isActive ? 'bg-forest-700 text-white' : 'text-ink hover:bg-beige-100'
                      }`
                    }
                  >
                    {item.label}
                  </NavLink>
                ))}
              </nav>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="bg-forest-700 text-beige-100 mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
            <div>
              <p className="font-display text-xl text-white">Bois de chauffage</p>
              <p className="mt-2 text-sm text-beige-200/80">
                Votre bois. Votre chaleur. Directement chez vous.
              </p>
            </div>
            <div>
              <p className="text-sm font-semibold text-white mb-3">À propos de nous</p>
              <ul className="space-y-2 text-sm">
                <li><Link to="/qui-sommes-nous" className="hover:text-white transition-colors">Qui sommes-nous</Link></li>
                <li><Link to="/lieferung" className="hover:text-white transition-colors">Expédition</Link></li>
                <li><Link to="/widerruf" className="hover:text-white transition-colors">Remboursement</Link></li>
                <li><Link to="/impressum" className="hover:text-white transition-colors">Mentions légales</Link></li>
              </ul>
            </div>
            <div>
              <p className="text-sm font-semibold text-white">Modes de paiement</p>
            </div>
            <div>
              <p className="text-sm font-semibold text-white mb-3">Service</p>
              <ul className="space-y-2 text-sm">
                <li><Link to="/lieferung" className="hover:text-white transition-colors">Livraison</Link></li>
                <li><Link to="/sendungsverfolgung" className="hover:text-white transition-colors">Suivi de commande</Link></li>
                <li><Link to="/kontakt" className="hover:text-white transition-colors">Contact</Link></li>
              </ul>
            </div>
          </div>
          <div className="mt-10 pt-6 border-t border-forest-600 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-beige-200/70">
            <p>© {new Date().getFullYear()} Bois de chauffage</p>
            <Link to="/admin" className="hover:text-white transition-colors">
              Administration
            </Link>
          </div>
        </div>
      </footer>

      <a
        href="https://wa.me/447451293775"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Contacter BrennHolz MainRhön eGbR sur WhatsApp"
        className="fixed bottom-6 right-6 z-40 inline-flex items-center gap-2 rounded-full bg-forest-700 px-5 py-3 font-semibold text-white shadow-lg transition-colors hover:bg-forest-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-700"
      >
        <MessageCircle className="h-5 w-5" aria-hidden="true" />
        WhatsApp
      </a>
    </div>
  );
}
