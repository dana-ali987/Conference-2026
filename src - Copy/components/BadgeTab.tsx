import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { CheckCircle2, Download, GraduationCap, Printer } from 'lucide-react';
import { useLang } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';

export function BadgeTab() {
  const { t } = useLang();
  const { user } = useAuth();
  const [qrDataUrl, setQrDataUrl] = useState<string>('');

  useEffect(() => {
    if (!user) return;
    const payload = JSON.stringify({
      code: user.registration_code,
      name: user.full_name,
      role: user.role,
    });
    QRCode.toDataURL(payload, {
      width: 240,
      margin: 2,
      color: { dark: '#0f172a', light: '#ffffff' },
    })
      .then(setQrDataUrl)
      .catch(console.error);
  }, [user]);

  if (!user) return null;

  const downloadQr = () => {
    if (!qrDataUrl) return;
    const a = document.createElement('a');
    a.href = qrDataUrl;
    a.download = `${user.registration_code}-qr.png`;
    a.click();
  };

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">{t('badgeTitle')}</h2>
          <p className="text-xs text-slate-500">{t('badgeHint')}</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={downloadQr}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
          >
            <Download className="h-4 w-4" />
            {t('downloadQr')}
          </button>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700"
          >
            <Printer className="h-4 w-4" />
            {t('printBadge')}
          </button>
        </div>
      </div>

      {/* Printable Badge Card */}
      <div className="mx-auto max-w-md overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-lg">
        <div className="bg-gradient-to-r from-indigo-700 via-indigo-600 to-teal-500 px-6 py-5 text-white">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <GraduationCap className="h-6 w-6" />
              <span className="text-sm font-bold">{t('appShort')}</span>
            </div>
            <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-bold uppercase tracking-wide backdrop-blur">
              {user.role === 'presenter' ? t('roleShortPresenter') : t('roleShortAttendee')}
            </span>
          </div>
          <div className="mt-2 text-xs text-indigo-100">{t('heroBadge')}</div>
        </div>

        <div className="p-6 text-center">
          <h3 className="text-xl font-extrabold text-slate-900">{user.full_name}</h3>
          {user.academic_title && (
            <p className="mt-1 text-sm font-medium text-indigo-600">{user.academic_title}</p>
          )}
          <p className="mt-0.5 text-sm text-slate-600">{user.institution}</p>

          <div className="my-6 flex justify-center">
            <div className="rounded-2xl border-2 border-slate-100 bg-white p-3 shadow-inner">
              {qrDataUrl ? (
                <img src={qrDataUrl} alt="QR Code" className="h-48 w-48" />
              ) : (
                <div className="flex h-48 w-48 items-center justify-center text-xs text-slate-400">
                  {t('loading')}
                </div>
              )}
            </div>
          </div>

          <div
            dir="ltr"
            className="inline-block rounded-xl bg-slate-900 px-5 py-2 font-mono text-base font-bold tracking-widest text-white"
          >
            {user.registration_code}
          </div>

          <div className="mt-4 flex items-center justify-center gap-2 text-xs font-semibold">
            {user.checked_in ? (
              <span className="inline-flex items-center gap-1 text-emerald-600">
                <CheckCircle2 className="h-4 w-4" />
                {t('checkedInYes')}
              </span>
            ) : (
              <span className="text-slate-400">{t('checkedInNo')}</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
