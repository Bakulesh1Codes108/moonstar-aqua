import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { StoreProvider, useStore } from './context/StoreContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import HomePage from './pages/HomePage';
import SearchPage from './pages/SearchPage';
import ProductDetailPage from './pages/ProductDetailPage';
import CartPage from './pages/CartPage';
import OrderStatusPage from './pages/OrderStatusPage';
import OrdersPage from './pages/OrdersPage';
import PolicyPage from './pages/PolicyPage';
import AdminPage from './pages/AdminPage';
import CatalogPage from './pages/CatalogPage';
import LiveBuyerToast from './components/LiveBuyerToast';
import ChatBoxWidget from './components/ChatBoxWidget';
import WhatsAppCommunityPopin from './components/WhatsAppCommunityPopin';
import PromoOfferPopup from './components/PromoOfferPopup';
import ProfileAuthModal from './components/ProfileAuthModal';
import BlogSignInPromptModal from './components/BlogSignInPromptModal';

const BlogPage = lazy(() => import('./pages/BlogPage'));

function ToastBanner() {
  const { toast } = useStore();
  if (!toast) return null;
  return (
    <div className="pointer-events-none fixed left-1/2 top-4 z-50 -translate-x-1/2 px-4">
      <div
        className={`rounded-2xl px-4 py-2.5 text-xs font-extrabold text-white shadow-xl ${
          toast.type === 'error' ? 'bg-[#B91C1C]' : 'bg-[#0B3B2E]'
        }`}
      >
        {toast.message}
      </div>
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <BrowserRouter>
        <div className="flex min-h-screen flex-col">
          <Navbar />
          <ToastBanner />
          <main id="main-content" className="flex-1">
            <Suspense fallback={<div className="p-10 text-center text-xs text-[#587266]">Loading...</div>}>
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/catalog" element={<CatalogPage />} />
                <Route path="/blog" element={<BlogPage />} />
                <Route path="/blog/:slug" element={<BlogPage />} />
                <Route path="/search" element={<SearchPage />} />
                <Route path="/product/:id/:slug" element={<ProductDetailPage />} />
                <Route path="/cart" element={<CartPage />} />
                <Route path="/order-status/:code" element={<OrderStatusPage />} />
                <Route path="/orders" element={<OrdersPage />} />
                <Route path="/policy" element={<PolicyPage />} />
                <Route path="/admin" element={<AdminPage />} />
              </Routes>
            </Suspense>
          </main>
          <Footer />
          <LiveBuyerToast />
          <WhatsAppCommunityPopin />
          <PromoOfferPopup />
          <ChatBoxWidget />
          <ProfileAuthModal />
          <BlogSignInPromptModal />
        </div>
      </BrowserRouter>
    </StoreProvider>
  );
}
