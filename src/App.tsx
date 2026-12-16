import { Routes, Route } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import type { Product } from '@/types';
import { PublicLayout } from '@/app/layouts/PublicLayout';
import { CookieBanner } from '@/components/ui/CookieBanner';
import { NewsletterPopup } from '@/components/ui/NewsletterPopup';
import { SettingsProvider } from '@/features/settings/SettingsContext';
import { HomePage } from '@/pages/public/HomePage';
import { ShopPage, CategoryPage } from '@/pages/public/ShopPages';
import { ProductPage } from '@/pages/public/ProductPage';
import { CartPage } from '@/pages/public/CartPage';
import { CheckoutPage } from '@/pages/public/CheckoutPage';
import { OrderConfirmationPage, OrderFinalizePage } from '@/pages/public/OrderPages';
import { TrackingPage, ContactPage, DeliveryPage } from '@/pages/public/InfoPages';
import { NewsletterPage, DiscountDeliveredPage } from '@/pages/public/NewsletterPages';
import { NewsletterConfirmRedirect } from '@/pages/public/NewsletterConfirmRedirect';
import { LegalPage, NotFoundPage } from '@/pages/public/LegalPage';
import { AboutPage } from '@/pages/public/AboutPage';
import { AdminApp } from '@/admin/AdminApp';
import { useCatalog } from '@/features/shop/useCatalog';

function WithChrome({ children }: { children: React.ReactNode }) {
  const { products } = useCatalog();
  return (
    <PublicLayout products={products}>
      {children}
      <CookieBanner />
      <NewsletterPopup />
    </PublicLayout>
  );
}

function PublicShop({ children }: { children: (products: Product[]) => React.ReactNode }) {
  const { products, loading, error } = useCatalog();
  return (
    <WithChrome>
      {loading ? <PageLoader error={error} /> : children(products)}
    </WithChrome>
  );
}

function PageLoader({ error }: { error: string | null }) {
  return (
    <div className="max-w-7xl mx-auto px-4 py-24 text-center">
      {error ? <p className="text-error">{error}</p> : <Loader2 className="w-8 h-8 text-forest-700 animate-spin mx-auto" />}
    </div>
  );
}

export default function App() {
  return (
    <SettingsProvider>
      <Routes>
        {/* Admin (own layout, no public chrome) */}
        <Route path="/admin/*" element={<AdminApp />} />

        {/* Public */}
        <Route
          path="/"
          element={
            <PublicShop>
              {(products) => <HomePage products={products} />}
            </PublicShop>
          }
        />
        <Route
          path="/brennholz"
          element={
            <PublicShop>
              {(products) => <ShopPage products={products} />}
            </PublicShop>
          }
        />
        <Route
          path="/kategorie/:slug"
          element={
            <PublicShop>
              {(products) => <CategoryPage products={products} />}
            </PublicShop>
          }
        />
        <Route
          path="/produkt/:slug"
          element={
            <PublicShop>
              {(products) => <ProductPage products={products} />}
            </PublicShop>
          }
        />
        <Route
          path="/warenkorb"
          element={
            <WithChrome>
              <CartPage />
            </WithChrome>
          }
        />
        <Route
          path="/kasse"
          element={
            <WithChrome>
              <CheckoutPage />
            </WithChrome>
          }
        />
        <Route
          path="/bestellung/danke"
          element={
            <WithChrome>
              <OrderConfirmationPage />
            </WithChrome>
          }
        />
        <Route
          path="/bestellung/bestaetigen"
          element={
            <WithChrome>
              <OrderFinalizePage />
            </WithChrome>
          }
        />
        <Route
          path="/bestellung/verfolgen"
          element={
            <WithChrome>
              <TrackingPage />
            </WithChrome>
          }
        />
        <Route
          path="/kontakt"
          element={
            <WithChrome>
              <ContactPage />
            </WithChrome>
          }
        />
        <Route
          path="/qui-sommes-nous"
          element={
            <WithChrome>
              <AboutPage />
            </WithChrome>
          }
        />
        <Route
          path="/lieferung"
          element={
            <WithChrome>
              <DeliveryPage />
            </WithChrome>
          }
        />
        <Route
          path="/newsletter"
          element={
            <WithChrome>
              <NewsletterPage />
            </WithChrome>
          }
        />
        <Route
          path="/rabattcode"
          element={
            <WithChrome>
              <DiscountDeliveredPage />
            </WithChrome>
          }
        />
        <Route path="/bestellung/rabatt" element={<NewsletterConfirmRedirect />} />
        {Object.keys({
          impressum: 1,
          datenschutz: 1,
          agb: 1,
          widerruf: 1,
          versandbedingungen: 1,
          zahlungsbedingungen: 1,
          'cookie-einstellungen': 1,
        }).map((page) => (
          <Route
            key={page}
            path={`/${page}`}
            element={
              <WithChrome>
                <LegalPage page={page} />
              </WithChrome>
            }
          />
        ))}
        <Route
          path="*"
          element={
            <WithChrome>
              <NotFoundPage />
            </WithChrome>
          }
        />
      </Routes>
    </SettingsProvider>
  );
}
