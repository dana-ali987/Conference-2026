import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  CheckCircle2,
  CreditCard,
  FileText,
  QrCode,
  Sparkles,
  UserPlus,
} from 'lucide-react';
import { useLang } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { useConference } from '../context/ConferenceContext';
import type { AppPage } from './Navbar';

interface LandingPageProps {
  onNavigate: (page: AppPage) => void;
}

export function LandingPage({ onNavigate }: LandingPageProps) {
  const { lang, dir, t } = useLang();
  const { user } = useAuth();
  const { tracks, settings } = useConference();
  const ArrowIcon = dir === 'rtl' ? ArrowLeft : ArrowRight;
  const confName = lang === 'ku' ? settings.conf_name_ku : settings.conf_name_en;
  const confDate = lang === 'ku' ? settings.conf_date_ku : settings.conf_date_en;

  const steps = [
    { icon: UserPlus, title: t('step1Title'), desc: t('step1Desc'), color: 'bg-indigo-50 text-indigo-600' },
    { icon: FileText, title: t('step2Title'), desc: t('step2Desc'), color: 'bg-teal-50 text-teal-600' },
    { icon: CheckCircle2, title: t('step3Title'), desc: t('step3Desc'), color: 'bg-amber-50 text-amber-600' },
    { icon: QrCode, title: t('step4Title'), desc: t('step4Desc'), color: 'bg-violet-50 text-violet-600' },
  ];

  return (
    <div className="space-y-16 pb-16">
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 py-16 text-white sm:py-24">
        <div className="pointer-events-none absolute inset-0 opacity-20">
          <div className="absolute -top-24 start-1/4 h-96 w-96 rounded-full bg-indigo-500 blur-3xl" />
          <div className="absolute -bottom-24 end-1/4 h-96 w-96 rounded-full bg-teal-400 blur-3xl" />
        </div>

        <div className="relative mx-auto max-w-5xl px-4 text-center sm:px-6">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-indigo-400/30 bg-indigo-500/15 px-4 py-1.5 text-xs font-medium text-indigo-200 sm:text-sm">
            <Calendar className="h-4 w-4 text-teal-300" />
            {confDate}
          </div>

          <h1 className="mx-auto max-w-3xl text-3xl font-extrabold leading-tight tracking-tight sm:text-5xl">
            {confName}
          </h1>

          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
            {t('heroDesc')}
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            {user ? (
              <button
                onClick={() => onNavigate(user.role === 'admin' ? 'admin' : 'dashboard')}
                className="inline-flex items-center gap-2 rounded-xl bg-teal-500 px-6 py-3.5 text-sm font-bold text-slate-950 shadow-lg shadow-teal-500/25 transition hover:bg-teal-400 sm:text-base"
              >
                {user.role === 'admin' ? t('navAdmin') : t('navDashboard')}
                <ArrowIcon className="h-4 w-4" />
              </button>
            ) : (
              <>
                <button
                  onClick={() => onNavigate('register')}
                  className="inline-flex items-center gap-2 rounded-xl bg-teal-500 px-6 py-3.5 text-sm font-bold text-slate-950 shadow-lg shadow-teal-500/25 transition hover:bg-teal-400 sm:text-base"
                >
                  {t('ctaRegister')}
                  <ArrowIcon className="h-4 w-4" />
                </button>
                <button
                  onClick={() => onNavigate('login')}
                  className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-6 py-3.5 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/20 sm:text-base"
                >
                  {t('ctaLogin')}
                </button>
              </>
            )}
          </div>
        </div>
      </section>

      {/* 4-Step Process */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((step, i) => {
            const Icon = step.icon;
            return (
              <div
                key={i}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:shadow-md"
              >
                <div className={`mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl ${step.color}`}>
                  <Icon className="h-6 w-6" />
                </div>
                <h3 className="text-base font-bold text-slate-900">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{step.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Tracks & Fees */}
      <section className="mx-auto grid max-w-6xl gap-8 px-4 sm:px-6 lg:grid-cols-2">
        {/* Tracks */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="mb-5 flex items-center gap-2.5">
            <Sparkles className="h-5 w-5 text-indigo-600" />
            <h2 className="text-xl font-bold text-slate-900">{t('tracksHeading')}</h2>
          </div>
          <ul className="space-y-3">
            {tracks.map((track, idx) => (
              <li
                key={track.id}
                className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-800"
              >
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-700">
                  {idx + 1}
                </span>
                <div>
                  <div>{lang === 'ku' ? track.name_ku : track.name_en}</div>
                  {(lang === 'ku' ? track.description_ku : track.description_en) && (
                    <div className="mt-0.5 text-xs font-normal text-slate-500">
                      {lang === 'ku' ? track.description_ku : track.description_en}
                    </div>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>

        {/* Fees */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="mb-5 flex items-center gap-2.5">
            <CreditCard className="h-5 w-5 text-teal-600" />
            <h2 className="text-xl font-bold text-slate-900">{t('feesHeading')}</h2>
          </div>
          <div className="space-y-4">
            <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-bold text-indigo-950">{t('feePresenterTitle')}</h3>
                <span className="rounded-lg bg-indigo-600 px-3 py-1 text-lg font-extrabold text-white">
                  ${settings.fee_presenter}
                </span>
              </div>
              <p className="mt-2 text-sm text-slate-600">{t('feePresenterDesc')}</p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-bold text-slate-900">{t('feeAttendeeTitle')}</h3>
                <span className="rounded-lg bg-slate-800 px-3 py-1 text-lg font-extrabold text-white">
                  ${settings.fee_attendee}
                </span>
              </div>
              <p className="mt-2 text-sm text-slate-600">{t('feeAttendeeDesc')}</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
