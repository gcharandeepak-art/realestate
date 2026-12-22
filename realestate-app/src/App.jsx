import React, { useState, lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { LangProvider } from './context/LangContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import IntroScreen from './components/IntroScreen';
import Footer from './components/Footer';
import LandingPage from './pages/LandingPage';
// Other pages load when first opened, so the app starts faster
const LoginPage      = lazy(() => import('./pages/LoginPage'));
const ListingsPage   = lazy(() => import('./pages/ListingsPage'));
const AddListingPage = lazy(() => import('./pages/AddListingPage'));
const MyListingsPage = lazy(() => import('./pages/MyListingsPage'));
const ContactPage    = lazy(() => import('./pages/ContactPage'));
import FloatingContact from './components/FloatingContact';
import RequestWatcher from './components/RequestWatcher';
import InstallButton from './components/InstallButton';

function ProtectedRoute({ children }) {
  const { currentUser } = useAuth();
  if (!currentUser) return <Navigate to="/login" replace />;
  return children;
}

function AppRoutes() {
  const navigate = useNavigate();

  // The opening scene plays once per browser tab/session.
  // Add ?intro to the URL (e.g. http://localhost:5173/?intro) to replay it.
  const [introDone, setIntroDone] = useState(() => {
    const forced = new URLSearchParams(window.location.search).has('intro');
    return !forced && sessionStorage.getItem('dl_intro') === '1';
  });

  function finishIntro(path) {
    sessionStorage.setItem('dl_intro', '1');
    setIntroDone(true);
    navigate(path || '/', { replace: true });
  }

  if (!introDone) return <IntroScreen onFinish={finishIntro} />;

  return (
    <>
      <Navbar />
      <Suspense fallback={<div style={{ minHeight: '100vh', background: '#0a0a0a' }} />}>
      <Routes>
        <Route path="/"            element={<LandingPage />} />
        <Route path="/login"       element={<LoginPage />} />
        <Route path="/contact"     element={<ContactPage />} />
        <Route path="/listings"    element={<ListingsPage />} />
        <Route path="/add-listing" element={<ProtectedRoute><AddListingPage /></ProtectedRoute>} />
        <Route path="/edit-listing/:id" element={<ProtectedRoute><AddListingPage /></ProtectedRoute>} />
        <Route path="/my-listings" element={<ProtectedRoute><MyListingsPage /></ProtectedRoute>} />
        <Route path="*"            element={<Navigate to="/" />} />
      </Routes>
      </Suspense>
      <Footer />
      <FloatingContact />
      <RequestWatcher />
      <InstallButton variant="banner" />
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <LangProvider>
        <AuthProvider>
          <AppRoutes />
          <Toaster
            position="top-right"
            toastOptions={{
              style: { background: '#1a1a1a', color: '#fff', border: '1px solid rgba(245,158,11,0.3)', fontFamily: 'Poppins' },
              success: { iconTheme: { primary: '#f59e0b', secondary: '#fff' } },
              error:   { iconTheme: { primary: '#ef4444', secondary: '#fff' } },
            }}
          />
        </AuthProvider>
      </LangProvider>
    </BrowserRouter>
  );
}
