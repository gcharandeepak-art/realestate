import React, { useState } from 'react';
import { Toaster } from 'react-hot-toast';
import { isAdminLoggedIn, adminLogout } from './utils/admin';
import AdminLogin from './pages/AdminLogin';
import AdminDashboard from './pages/AdminDashboard';

export default function App() {
  const [authed, setAuthed] = useState(isAdminLoggedIn());

  return (
    <>
      {authed
        ? <AdminDashboard onLogout={() => { adminLogout(); setAuthed(false); }} />
        : <AdminLogin onDone={() => setAuthed(true)} />}
      <Toaster
        position="top-right"
        toastOptions={{
          style: { background: '#1a1a1a', color: '#fff', border: '1px solid rgba(245,158,11,0.3)', fontFamily: 'Poppins' },
          success: { iconTheme: { primary: '#f59e0b', secondary: '#fff' } },
          error:   { iconTheme: { primary: '#ef4444', secondary: '#fff' } },
        }}
      />
    </>
  );
}
