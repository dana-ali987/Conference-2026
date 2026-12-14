import React, { useState } from 'react';
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Clock,
  CreditCard,
  Printer,
  Upload,
} from 'lucide-react';
import { useLang } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import type { PaymentStatus } from '../types';

export function paymentBadgeClass(status: PaymentStatus) {
  switch (status) {
    case 'paid':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'pending_verification':
      return 'bg-amber-50 text-amber-700 border-amber-200';
    case 'rejected':
      return 'bg-rose-50 text-rose-700 border-rose-200';
    default:
      return 'bg-slate-100 text-slate-700 border-slate-200';
  }
}

export function PaymentTab() {
  const { t } = useLang();
  const { token, user, payment, refreshProfile } = useAuth();

  const [method, setMethod] = useState<'card' | 'bank_transfer'>('card');
  const [reference, setReference] = useState('');
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!user || !payment) return null;

  const handlePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('method', method);
      formData.append('reference_number', reference);
      if (receiptFile) formData.append('receipt', receiptFile);

      const res = await fetch('/api/payments/submit', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Payment failed');
      await refreshProfile();
      setReference('');
      setReceiptFile(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Payment error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Official Printable Invoice */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-5">
          <div>
            <h2 className="text-xl font-extrabold text-slate-900">{t('invoiceTitle')}</h2>
            <p className="mt-1 text-xs text-slate-500">{t('appName')}</p>
          </div>
          <div className="flex items-center gap-2">
            <span
              className={`rounded-full border px-3 py-1 text-xs font-bold ${paymentBadgeClass(
                payment.status
              )}`}
            >
              {t(`pay_${payment.status}` as const)}
            </span>
            <button
              onClick={() => window.print()}
              className="no-print inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Printer className="h-3.5 w-3.5" />
              {t('printInvoice')}
            </button>
          </div>
        </div>

        <div className="mt-5 grid gap-4 text-sm sm:grid-cols-2">
          <div className="space-y-1">
            <div className="text-xs font-semibold text-slate-400">{t('fullName')}</div>
            <div className="font-bold text-slate-900">{user.full_name}</div>
            <div className="text-xs text-slate-600">{user.institution}</div>
            <div className="text-xs text-slate-500" dir="ltr">
              {user.email}
            </div>
          </div>

          <div className="space-y-1 sm:text-end">
            <div className="text-xs font-semibold text-slate-400">{t('invoiceNumber')}</div>
            <div className="font-mono font-bold text-slate-900" dir="ltr">
              {payment.invoice_number}
            </div>
            <div className="text-xs text-slate-500">
              {t('regCodeLabel')}: <span className="font-mono font-semibold">{user.registration_code}</span>
            </div>
            {payment.reference_number && (
              <div className="text-xs text-slate-500">
                Ref: <span className="font-mono">{payment.reference_number}</span>
              </div>
            )}
          </div>
        </div>

        <div className="mt-6 rounded-xl bg-slate-50 p-4">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium text-slate-700">
              {user.role === 'presenter' ? t('feePresenterTitle') : t('feeAttendeeTitle')}
            </span>
            <span className="text-lg font-extrabold text-slate-900">
              ${payment.amount} {payment.currency}
            </span>
          </div>
        </div>

        {payment.status === 'paid' && (
          <div className="mt-5 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
            <CheckCircle2 className="h-5 w-5 shrink-0" />
            {t('paidSuccessMsg')}
          </div>
        )}

        {payment.status === 'pending_verification' && (
          <div className="mt-5 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-800">
            <Clock className="h-5 w-5 shrink-0" />
            {t('pendingVerifyMsg')}
          </div>
        )}
      </div>

      {/* Payment Action Form (when unpaid or rejected) */}
      {(payment.status === 'unpaid' || payment.status === 'rejected') && (
        <form
          onSubmit={handlePayment}
          className="no-print space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          {error && (
            <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {error}
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setMethod('card')}
              className={`flex items-center gap-3 rounded-xl border-2 p-4 text-start transition ${
                method === 'card'
                  ? 'border-indigo-600 bg-indigo-50/50'
                  : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              <CreditCard className="h-5 w-5 shrink-0 text-indigo-600" />
              <span className="text-sm font-bold text-slate-900">{t('payNowCard')}</span>
            </button>

            <button
              type="button"
              onClick={() => setMethod('bank_transfer')}
              className={`flex items-center gap-3 rounded-xl border-2 p-4 text-start transition ${
                method === 'bank_transfer'
                  ? 'border-indigo-600 bg-indigo-50/50'
                  : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              <Building2 className="h-5 w-5 shrink-0 text-teal-600" />
              <span className="text-sm font-bold text-slate-900">{t('payBankTransfer')}</span>
            </button>
          </div>

          {method === 'bank_transfer' && (
            <div className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  {t('referenceNumber')} *
                </label>
                <input
                  type="text"
                  required
                  value={reference}
                  onChange={(e) => setReference(e.target.value)}
                  placeholder="FIB-123456"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  {t('uploadReceipt')}
                </label>
                <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-4 text-sm text-slate-600 hover:border-indigo-400">
                  <Upload className="h-4 w-4 text-indigo-600" />
                  <span>{receiptFile ? receiptFile.name : 'PNG, JPG, PDF (Max 10MB)'}</span>
                  <input
                    type="file"
                    accept=".png,.jpg,.jpeg,.webp,.pdf"
                    className="hidden"
                    onChange={(e) => setReceiptFile(e.target.files?.[0] || null)}
                  />
                </label>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-indigo-600 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-60"
          >
            {submitting ? t('loading') : `${t('submitPayment')} ($${payment.amount})`}
          </button>
        </form>
      )}
    </div>
  );
}
