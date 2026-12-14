import { Globe, GraduationCap, LayoutDashboard, LogOut, ShieldCheck } from 'lucide-react';
import { useLang } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { useConference } from '../context/ConferenceContext';

export type AppPage = 'home' | 'login' | 'register' | 'dashboard' | 'admin';

interface NavbarProps {
  page: AppPage;
  onNavigate: (page: AppPage) => void;
}

export function Navbar({ page, onNavigate }: NavbarProps) {
  const { lang, toggleLang, t } = useLang();
  const { user, logout } = useAuth();
  const { settings } = useConference();
  const confDate = lang === 'ku' ? settings.conf_date_ku : settings.conf_date_en;

  return (
    <header className="no-print sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
        <button
          onClick={() => onNavigate('home')}
          className="flex items-center gap-2.5 text-start transition hover:opacity-85"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-teal-500 text-white shadow-sm">
            <GraduationCap className="h-6 w-6" />
          </div>
          <div>
            <div className="text-sm font-bold text-slate-900 sm:text-base">{t('appShort')}</div>
            <div className="hidden text-xs text-slate-500 sm:block">{confDate}</div>
          </div>
        </button>

        <nav className="flex items-center gap-2 sm:gap-3">
          <button
            onClick={toggleLang}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
            title="Switch Language"
          >
            <Globe className="h-3.5 w-3.5 text-indigo-600" />
            {lang === 'ku' ? 'EN' : 'کوردی'}
          </button>

          {user ? (
            <>
              {user.role === 'admin' ? (
                <button
                  onClick={() => onNavigate('admin')}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition sm:text-sm ${
                    page === 'admin'
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <ShieldCheck className="h-4 w-4" />
                  <span className="hidden sm:inline">{t('navAdmin')}</span>
                </button>
              ) : (
                <button
                  onClick={() => onNavigate('dashboard')}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition sm:text-sm ${
                    page === 'dashboard'
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <LayoutDashboard className="h-4 w-4" />
                  <span className="hidden sm:inline">{t('navDashboard')}</span>
                </button>
              )}

              <div className="hidden items-center gap-2 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700 md:flex">
                <span className="max-w-[140px] truncate">{user.full_name}</span>
              </div>

              <button
                onClick={() => {
                  logout();
                  onNavigate('home');
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{t('navLogout')}</span>
              </button>
            </>
          ) : (
            <>
              <button
                onClick={() => onNavigate('login')}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition sm:text-sm ${
                  page === 'login'
                    ? 'bg-slate-200 text-slate-900'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                {t('navLogin')}
              </button>
              <button
                onClick={() => onNavigate('register')}
                className="rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-700 sm:text-sm"
              >
                {t('navRegister')}
              </button>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
