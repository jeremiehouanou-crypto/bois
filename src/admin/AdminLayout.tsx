import { NavLink, Route, Routes, useNavigate } from 'react-router-dom';
import { useAdminSession } from '@/admin/useAdminSession';
import { AdminDashboardPage } from '@/admin/AdminDashboardPage';
import { AdminProductsPage } from '@/admin/AdminProductsPage';
import { AdminCategoriesPage } from '@/admin/AdminCategoriesPage';
import { AdminOrdersPage } from '@/admin/AdminOrdersPage';
import { AdminDiscountsPage } from '@/admin/AdminDiscountsPage';
import { AdminShippingPage } from '@/admin/AdminShippingPage';
import { AdminSettingsPage } from '@/admin/AdminSettingsPage';
import {
  LayoutDashboard, Package, Tags, ClipboardList, Ticket, Truck, Settings, LogOut, Flame,
} from 'lucide-react';

const NAV = [
  { to: '/admin', label: 'Tableau de bord', icon: LayoutDashboard, end: true },
  { to: '/admin/produkte', label: 'Produits', icon: Package },
  { to: '/admin/kategorien', label: 'Catégories', icon: Tags },
  { to: '/admin/bestellungen', label: 'Commandes', icon: ClipboardList },
  { to: '/admin/rabatte', label: 'Réductions & Newsletter', icon: Ticket },
  { to: '/admin/lieferung', label: 'Zones de livraison', icon: Truck },
  { to: '/admin/einstellungen', label: 'Paramètres', icon: Settings },
];

export function AdminLayout() {
  const { signOut } = useAdminSession();
  const navigate = useNavigate();

  async function handleSignOut() {
    await signOut();
    navigate('/admin/login', { replace: true });
  }

  return (
    <div className="min-h-screen bg-cream flex flex-col md:flex-row">
      {/* Sidebar (desktop) */}
      <aside className="hidden md:flex w-64 shrink-0 bg-forest-900 text-white flex-col">
        <div className="px-5 py-6 flex items-center gap-2.5 border-b border-forest-800">
          <Flame className="w-6 h-6 text-beige-300" />
          <div>
            <p className="font-display text-lg leading-tight">Bois de chauffage</p>
            <p className="text-[11px] text-forest-200">Administration</p>
          </div>
        </div>
        <nav className="flex-1 py-4">
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex items-center gap-3 px-5 py-2.5 text-sm transition-colors ${
                  isActive ? 'bg-forest-700 text-white font-medium' : 'text-forest-100 hover:bg-forest-800'
                }`
              }
            >
              <Icon className="w-4 h-4" />
              {label}
            </NavLink>
          ))}
        </nav>
        <button
          onClick={handleSignOut}
          className="flex items-center gap-3 px-5 py-4 text-sm text-forest-100 hover:bg-forest-800 border-t border-forest-800"
        >
          <LogOut className="w-4 h-4" /> Déconnexion
        </button>
      </aside>

      {/* Mobile top bar */}
      <div className="md:hidden bg-forest-900 text-white px-4 py-3 flex items-center justify-between sticky top-0 z-20">
        <div className="flex items-center gap-2">
          <Flame className="w-5 h-5 text-beige-300" />
          <span className="font-display">Administration</span>
        </div>
        <button onClick={handleSignOut} aria-label="Déconnexion" className="p-2">
          <LogOut className="w-5 h-5" />
        </button>
      </div>

      <main className="flex-1 min-w-0">
        <Routes>
          <Route index element={<AdminDashboardPage />} />
          <Route path="produkte" element={<AdminProductsPage />} />
          <Route path="kategorien" element={<AdminCategoriesPage />} />
          <Route path="bestellungen" element={<AdminOrdersPage />} />
          <Route path="rabatte" element={<AdminDiscountsPage />} />
          <Route path="lieferung" element={<AdminShippingPage />} />
          <Route path="einstellungen" element={<AdminSettingsPage />} />
        </Routes>
      </main>

      {/* Mobile bottom nav */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 bg-white border-t border-beige-200 flex z-20">
        {NAV.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `flex-1 flex flex-col items-center gap-0.5 py-2 text-[10px] ${
                isActive ? 'text-forest-700 font-medium' : 'text-inkSoft'
              }`
            }
          >
            <Icon className="w-5 h-5" />
            {label.split(' ')[0]}
          </NavLink>
        ))}
      </nav>
      <div className="md:hidden h-14" />
    </div>
  );
}
