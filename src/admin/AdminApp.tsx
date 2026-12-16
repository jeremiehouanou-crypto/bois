import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AdminLogin } from '@/admin/AdminLogin';
import { useAdminSession } from '@/admin/useAdminSession';
import { AdminLayout } from '@/admin/AdminLayout';
import { AdminDashboardPage } from '@/admin/AdminDashboardPage';
import { AdminProductsPage } from '@/admin/AdminProductsPage';
import { AdminCategoriesPage } from '@/admin/AdminCategoriesPage';
import { AdminOrdersPage } from '@/admin/AdminOrdersPage';
import { AdminDiscountsPage } from '@/admin/AdminDiscountsPage';
import { AdminShippingPage } from '@/admin/AdminShippingPage';
import { AdminSettingsPage } from '@/admin/AdminSettingsPage';
import { Loader2 } from 'lucide-react';

function RequireAdmin({ children }: { children: React.ReactNode }) {
  const { session, loading } = useAdminSession();
  const location = useLocation();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-cream">
        <Loader2 className="w-8 h-8 text-forest-700 animate-spin" />
      </div>
    );
  }
  if (!session) return <Navigate to="/admin/login" state={{ from: location.pathname }} replace />;
  return <>{children}</>;
}

export function AdminApp() {
  return (
    <Routes>
      <Route path="/login" element={<AdminLogin />} />
      <Route
        path="*"
        element={
          <RequireAdmin>
            <AdminLayout />
          </RequireAdmin>
        }
      />
    </Routes>
  );
}

export { AdminDashboardPage, AdminProductsPage, AdminCategoriesPage, AdminOrdersPage, AdminDiscountsPage, AdminShippingPage, AdminSettingsPage };
