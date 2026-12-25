import React, { useState, useEffect, lazy, Suspense } from 'react';
import { setIntroCover } from './utils/introCover';
import { BrowserRouter, Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom';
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
import lenis from './utils/smoothScroll';

// Visitors who are not logged in are sent to the login page, and come back here after logging in
function ProtectedRoute({ children, message }) {
  const { currentUser } = useAuth();
  const location = useLocation();
  if (!currentUser) return <Navigate to="/login" replace state={{ from: location.pathname + location.search, message }} />;
  return children;
}

// Every page change starts at the top (otherwise the next page opens at the same scroll position, e.g. the bottom)
function ScrollToTop() {
  const { pathname, search } = useLocation();
  useEffect(() => {
    if (lenis) lenis.scrollTo(0, { immediate: true, force: true }); else window.scrollTo(0, 0);
  }, [pathname, search]);
  return null;
}
function AppRoutes() {
  const navigate = useNavigate();

  // The opening scene plays once per browser tab/session.
  // Add ?intro to the URL (e.g. http://localhost:5173/?intro) to replay it.
  const [introDone, setIntroDone] = useState(() => {
    const forced = new URLSearchParams(window.location.search).has('intro');
    return !forced && sessionStorage.getItem('dl_intro') === '1';
  });
  // 'none'     : intro playing, app not built yet
  // 'behind'   : app built behind the intro (clipped to one screen, 3D paused)
  // 'entering' : intro flies away, app comes forward out of the depth
  // 'done'     : normal app
  const [stage, setStage] = useState(introDone ? 'done' : 'none');
  const reduceMotion = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  // the app's 3D stays paused while covered and during the fly-in, and resumes a moment after it has landed
  useEffect(() => {
    if (stage === 'behind' || stage === 'entering') { setIntroCover(true); return undefined; }
    const id = setTimeout(() => setIntroCover(false), stage === 'done' ? 300 : 0);
    return () => clearTimeout(id);
  }, [stage]);

  function leaveIntro(path) {
    sessionStorage.setItem('dl_intro', '1');
    if (path && path !== window.location.pathname) navigate(path, { replace: true });
    if (lenis) lenis.scrollTo(0, { immediate: true }); else window.scrollTo(0, 0);
    setStage(reduceMotion ? 'done' : 'entering');
  }

  const shellClass = stage === 'behind' ? 'app-stage' : stage === 'entering' ? 'app-stage app-enter' : undefined;

  return (
    <>
      {stage !== 'none' && (
        <div className={shellClass}
          onAnimationEnd={e => { if (e.target === e.currentTarget) setStage('done'); }}>
          <AppMainMemo />
        </div>
      )}
      {!introDone && (
        <IntroScreen
          onPrepare={() => setStage(s => (s === 'none' ? 'behind' : s))}
          onLeave={leaveIntro}
          onFinish={() => setIntroDone(true)} />
      )}
      <style>{`
        /* While behind the intro and while flying in, the app is clipped to one screen: the page layout is
           settled before the transition starts, and the 3D layer is only screen-sized (light on phones). */
        .app-stage { height: 100vh; overflow: hidden; }
        /* home page comes forward out of the depth as the intro flies away */
        .app-enter { transform-origin: 50% 40vh; animation: appEnter 1s cubic-bezier(.2,.8,.2,1) .4s both; }
        @keyframes appEnter {
          from { opacity: 0; transform: perspective(1200px) translateZ(-520px) rotateX(12deg); }
          to   { opacity: 1; transform: none; }
        }
      `}</style>
    </>
  );
}

// The app never needs to re-render just because the intro changed stage
const AppMainMemo = React.memo(function AppMainMemoInner() { return <AppMain />; });

function AppMain() {
  return (
    <>
      <Navbar />
      <ScrollToTop />
      <Suspense fallback={<div style={{ minHeight: '100vh', background: '#0a0a0a' }} />}>
      <Routes>
        <Route path="/"            element={<LandingPage />} />
        <Route path="/login"       element={<LoginPage />} />
        <Route path="/contact"     element={<ProtectedRoute message="Please login or register first to sell or buy with us."><ContactPage /></ProtectedRoute>} />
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
