import { useEffect, useState } from 'react';
import { LanguageProvider, useLang } from './context/LanguageContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ConferenceProvider } from './context/ConferenceContext';
import { Navbar, type AppPage } from './components/Navbar';
import { LandingPage } from './components/LandingPage';
import { AuthView } from './components/AuthView';
import { ParticipantDashboard } from './components/ParticipantDashboard';
import { AdminDashboard } from './components/AdminDashboard';

function AppShell() {
  const { t } = useLang();
  const { user, loading } = useAuth();
  const [page, setPage] = useState<AppPage>('home');

  useEffect(() => {
    if (!loading && user) {
      if (page === 'login' || page === 'register') {
        setPage(user.role === 'admin' ? 'admin' : 'dashboard');
      }
    }
  }, [loading, user, page]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm font-semibold text-slate-500">
        {t('loading')}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar page={page} onNavigate={setPage} />
      <main>
        {page === 'home' && <LandingPage onNavigate={setPage} />}
        {(page === 'login' || page === 'register') && (
          <AuthView
            mode={page}
            onSwitch={setPage}
            onSuccess={(role) => setPage(role === 'admin' ? 'admin' : 'dashboard')}
          />
        )}
        {page === 'dashboard' &&
          (user ? <ParticipantDashboard /> : <AuthView mode="login" onSwitch={setPage} onSuccess={() => setPage('dashboard')} />)}
        {page === 'admin' &&
          (user?.role === 'admin' ? (
            <AdminDashboard />
          ) : (
            <AuthView mode="login" onSwitch={setPage} onSuccess={(r) => setPage(r === 'admin' ? 'admin' : 'dashboard')} />
          ))}
      </main>
    </div>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <ConferenceProvider>
        <AuthProvider>
          <AppShell />
        </AuthProvider>
      </ConferenceProvider>
    </LanguageProvider>
  );
}
