import { useState } from 'react';
import { CreditCard, FileText, QrCode } from 'lucide-react';
import { useLang } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { AbstractTab, statusBadgeClass } from './AbstractTab';
import { BadgeTab } from './BadgeTab';
import { PaymentTab, paymentBadgeClass } from './PaymentTab';

type Tab = 'abstracts' | 'badge' | 'payment';

export function ParticipantDashboard() {
  const { t } = useLang();
  const { user, abstracts, payment } = useAuth();
  const [tab, setTab] = useState<Tab>('abstracts');

  if (!user) return null;

  const latestAbstract = abstracts[0] || null;

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
      {/* Top Status Cards */}
      <div className="no-print grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="text-xs font-semibold text-slate-500">{t('regCodeLabel')}</div>
          <div className="mt-1 font-mono text-base font-extrabold text-slate-900" dir="ltr">
            {user.registration_code}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="text-xs font-semibold text-slate-500">{t('abstractStatus')}</div>
          <div className="mt-1.5">
            {latestAbstract ? (
              <span
                className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-bold ${statusBadgeClass(
                  latestAbstract.status
                )}`}
              >
                {t(`status_${latestAbstract.status}` as const)}
              </span>
            ) : (
              <span className="text-xs font-medium text-slate-400">—</span>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="text-xs font-semibold text-slate-500">{t('paymentStatus')}</div>
          <div className="mt-1.5">
            {payment && (
              <span
                className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-bold ${paymentBadgeClass(
                  payment.status
                )}`}
              >
                {t(`pay_${payment.status}` as const)} (${payment.amount})
              </span>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="text-xs font-semibold text-slate-500">{t('checkInStatus')}</div>
          <div className="mt-1 text-sm font-bold text-slate-900">
            {user.checked_in ? (
              <span className="text-emerald-600">{t('checkedInYes')}</span>
            ) : (
              <span className="text-slate-500">{t('checkedInNo')}</span>
            )}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="no-print flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        <button
          onClick={() => setTab('abstracts')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition ${
            tab === 'abstracts'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'bg-white text-slate-700 hover:bg-slate-100'
          }`}
        >
          <FileText className="h-4 w-4" />
          {t('tabAbstracts')}
        </button>

        <button
          onClick={() => setTab('badge')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition ${
            tab === 'badge'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'bg-white text-slate-700 hover:bg-slate-100'
          }`}
        >
          <QrCode className="h-4 w-4" />
          {t('tabBadge')}
        </button>

        <button
          onClick={() => setTab('payment')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition ${
            tab === 'payment'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'bg-white text-slate-700 hover:bg-slate-100'
          }`}
        >
          <CreditCard className="h-4 w-4" />
          {t('tabPayment')}
        </button>
      </div>

      {/* Active Tab Content */}
      {tab === 'abstracts' && <AbstractTab />}
      {tab === 'badge' && <BadgeTab />}
      {tab === 'payment' && <PaymentTab />}
    </div>
  );
}
