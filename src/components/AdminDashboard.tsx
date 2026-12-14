import React, { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  CreditCard,
  Download,
  Edit3,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  Layers,
  Plus,
  QrCode,
  Search,
  Settings,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { useLang } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { useConference } from '../context/ConferenceContext';
import type {
  AbstractItem,
  AbstractStatus,
  AdminOverview,
  AdminParticipant,
  ConferenceSettings,
  ConferenceTrack,
  Payment,
  PaymentStatus,
} from '../types';
import { statusBadgeClass } from './AbstractTab';
import { paymentBadgeClass } from './PaymentTab';

type AdminTab = 'abstracts' | 'participants' | 'payments' | 'tracks' | 'settings';

export function AdminDashboard() {
  const { lang, t } = useLang();
  const { token } = useAuth();
  const { refreshConference, getTrackName } = useConference();

  const [data, setData] = useState<AdminOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<AdminTab>('tracks');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [toast, setToast] = useState('');

  // Abstract edit/review modal
  const [editingAbstract, setEditingAbstract] = useState<AbstractItem | null>(null);

  // Participant edit modal
  const [editingParticipant, setEditingParticipant] = useState<AdminParticipant | null>(null);

  // Payment edit modal
  const [editingPayment, setEditingPayment] = useState<Payment | null>(null);

  // Track create/edit modal
  const [editingTrack, setEditingTrack] = useState<Partial<ConferenceTrack> | null>(null);

  // Settings form
  const [settingsForm, setSettingsForm] = useState<ConferenceSettings | null>(null);
  const [saving, setSaving] = useState(false);

  // QR Check-in
  const [qrInput, setQrInput] = useState('');
  const [checkInMsg, setCheckInMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  const loadOverview = useCallback(async () => {
    if (!token) return;
    try {
      const res = await fetch('/api/admin/overview', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const json: AdminOverview = await res.json();
        setData(json);
        setSettingsForm(json.settings);
      }
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  // ---------- TRACKS CRUD ----------
  const saveTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTrack || !token) return;
    setSaving(true);
    try {
      const isEdit = Boolean(editingTrack.id);
      const url = isEdit ? `/api/admin/tracks/${editingTrack.id}` : '/api/admin/tracks';
      const method = isEdit ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(editingTrack),
      });
      if (res.ok) {
        setEditingTrack(null);
        await Promise.all([loadOverview(), refreshConference()]);
        showToast(t('savedSuccess'));
      }
    } finally {
      setSaving(false);
    }
  };

  const deleteTrack = async (id: number) => {
    if (!token || !window.confirm(t('confirmDelete'))) return;
    const res = await fetch(`/api/admin/tracks/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      await Promise.all([loadOverview(), refreshConference()]);
      showToast(t('savedSuccess'));
    }
  };

  // ---------- SETTINGS ----------
  const saveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settingsForm || !token) return;
    setSaving(true);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(settingsForm),
      });
      if (res.ok) {
        await Promise.all([loadOverview(), refreshConference()]);
        showToast(t('savedSuccess'));
      }
    } finally {
      setSaving(false);
    }
  };

  // ---------- ABSTRACT FULL EDIT & DELETE ----------
  const saveAbstract = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAbstract || !token) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/abstracts/${editingAbstract.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          title: editingAbstract.title,
          track: editingAbstract.track,
          keywords: editingAbstract.keywords,
          co_authors: editingAbstract.co_authors,
          content: editingAbstract.content,
          status: editingAbstract.status,
          reviewer_notes: editingAbstract.reviewer_notes,
        }),
      });
      if (res.ok) {
        setEditingAbstract(null);
        await loadOverview();
        showToast(t('savedSuccess'));
      }
    } finally {
      setSaving(false);
    }
  };

  const deleteAbstract = async (id: number) => {
    if (!token || !window.confirm(t('confirmDelete'))) return;
    const res = await fetch(`/api/admin/abstracts/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      await loadOverview();
      showToast(t('savedSuccess'));
    }
  };

  // ---------- PARTICIPANT FULL EDIT & DELETE ----------
  const saveParticipant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingParticipant || !token) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/participants/${editingParticipant.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(editingParticipant),
      });
      if (res.ok) {
        setEditingParticipant(null);
        await loadOverview();
        showToast(t('savedSuccess'));
      }
    } finally {
      setSaving(false);
    }
  };

  const deleteParticipant = async (id: number) => {
    if (!token || !window.confirm(t('confirmDelete'))) return;
    const res = await fetch(`/api/admin/participants/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      await loadOverview();
      showToast(t('savedSuccess'));
    }
  };

  // ---------- PAYMENT EDIT ----------
  const savePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPayment || !token) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/payments/${editingPayment.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          amount: editingPayment.amount,
          method: editingPayment.method,
          reference_number: editingPayment.reference_number,
          status: editingPayment.status,
        }),
      });
      if (res.ok) {
        setEditingPayment(null);
        await loadOverview();
        showToast(t('savedSuccess'));
      }
    } finally {
      setSaving(false);
    }
  };

  const updatePaymentStatus = async (paymentId: number, status: 'paid' | 'rejected') => {
    if (!token) return;
    const res = await fetch(`/api/admin/payments/${paymentId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      await loadOverview();
      showToast(t('savedSuccess'));
    }
  };

  const handleCheckIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!qrInput.trim() || !token) return;
    setCheckInMsg(null);
    let code = qrInput.trim();
    try {
      const parsed = JSON.parse(code);
      if (parsed.code) code = parsed.code;
    } catch {
      // plain string
    }
    const res = await fetch('/api/admin/checkin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ registration_code: code }),
    });
    const json = await res.json();
    if (res.ok) {
      setCheckInMsg({
        type: 'ok',
        text: `${json.user.full_name} (${json.user.registration_code}) — ${t('checkedInYes')}`,
      });
      setQrInput('');
      await loadOverview();
    } else {
      setCheckInMsg({ type: 'err', text: json.error || 'Not found' });
    }
  };

  const downloadCsv = async (endpoint: string, filename: string) => {
    if (!token) return;
    const res = await fetch(endpoint, { headers: { Authorization: `Bearer ${token}` } });
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading || !data) {
    return (
      <div className="py-16 text-center text-sm font-medium text-slate-500">{t('loading')}</div>
    );
  }

  const q = search.trim().toLowerCase();

  const filteredAbstracts = data.abstracts.filter((a) => {
    const matchesStatus = statusFilter === 'all' || a.status === statusFilter;
    const matchesQuery =
      !q ||
      a.title.toLowerCase().includes(q) ||
      (a.author_name || '').toLowerCase().includes(q) ||
      (a.registration_code || '').toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  const filteredParticipants = data.participants.filter(
    (p) =>
      !q ||
      p.full_name.toLowerCase().includes(q) ||
      p.email.toLowerCase().includes(q) ||
      p.registration_code.toLowerCase().includes(q) ||
      p.institution.toLowerCase().includes(q)
  );

  const filteredPayments = data.payments.filter(
    (p) =>
      !q ||
      (p.full_name || '').toLowerCase().includes(q) ||
      p.invoice_number.toLowerCase().includes(q) ||
      (p.registration_code || '').toLowerCase().includes(q)
  );

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      {toast && (
        <div className="fixed bottom-6 end-6 z-50 flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white shadow-lg">
          <CheckCircle2 className="h-4 w-4" />
          {toast}
        </div>
      )}

      {/* Header + Export */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold text-slate-900">{t('adminTitle')}</h1>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => downloadCsv('/api/admin/export/participants', 'conference-participants.csv')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 shadow-sm hover:bg-slate-50"
          >
            <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
            {t('exportParticipants')}
          </button>
          <button
            onClick={() => downloadCsv('/api/admin/export/abstracts', 'conference-abstracts.csv')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 shadow-sm hover:bg-slate-50"
          >
            <FileSpreadsheet className="h-4 w-4 text-indigo-600" />
            {t('exportAbstracts')}
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="text-xs font-semibold text-slate-500">{t('statParticipants')}</div>
          <div className="mt-1 text-2xl font-extrabold text-slate-900">{data.stats.totalParticipants}</div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="text-xs font-semibold text-slate-500">{t('statAbstracts')}</div>
          <div className="mt-1 text-2xl font-extrabold text-indigo-600">{data.stats.totalAbstracts}</div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="text-xs font-semibold text-slate-500">{t('statPending')}</div>
          <div className="mt-1 text-2xl font-extrabold text-amber-600">{data.stats.pendingAbstracts}</div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="text-xs font-semibold text-slate-500">{t('statRevenue')}</div>
          <div className="mt-1 text-2xl font-extrabold text-emerald-600">${data.stats.paidRevenue}</div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="text-xs font-semibold text-slate-500">{t('statCheckedIn')}</div>
          <div className="mt-1 text-2xl font-extrabold text-teal-600">
            {data.stats.checkedIn} / {data.stats.totalParticipants}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setTab('tracks')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition sm:text-sm ${
              tab === 'tracks' ? 'bg-indigo-600 text-white' : 'bg-white text-slate-700 hover:bg-slate-100'
            }`}
          >
            <Layers className="h-4 w-4" />
            {t('adminTabTracks')}
          </button>
          <button
            onClick={() => setTab('abstracts')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition sm:text-sm ${
              tab === 'abstracts' ? 'bg-indigo-600 text-white' : 'bg-white text-slate-700 hover:bg-slate-100'
            }`}
          >
            <FileText className="h-4 w-4" />
            {t('adminTabAbstracts')}
          </button>
          <button
            onClick={() => setTab('participants')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition sm:text-sm ${
              tab === 'participants' ? 'bg-indigo-600 text-white' : 'bg-white text-slate-700 hover:bg-slate-100'
            }`}
          >
            <Users className="h-4 w-4" />
            {t('adminTabParticipants')}
          </button>
          <button
            onClick={() => setTab('payments')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition sm:text-sm ${
              tab === 'payments' ? 'bg-indigo-600 text-white' : 'bg-white text-slate-700 hover:bg-slate-100'
            }`}
          >
            <CreditCard className="h-4 w-4" />
            {t('adminTabPayments')}
            {data.stats.pendingPayments > 0 && (
              <span className="rounded-full bg-amber-400 px-1.5 py-0.5 text-xs font-extrabold text-slate-900">
                {data.stats.pendingPayments}
              </span>
            )}
          </button>
          <button
            onClick={() => setTab('settings')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition sm:text-sm ${
              tab === 'settings' ? 'bg-indigo-600 text-white' : 'bg-white text-slate-700 hover:bg-slate-100'
            }`}
          >
            <Settings className="h-4 w-4" />
            {t('adminTabSettings')}
          </button>
        </div>

        {(tab === 'abstracts' || tab === 'participants' || tab === 'payments') && (
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t('searchPlaceholder')}
                className="w-56 rounded-xl border border-slate-300 bg-white py-2 pe-3 ps-9 text-xs focus:border-indigo-500 focus:outline-none sm:w-64"
              />
            </div>
            {tab === 'abstracts' && (
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700"
              >
                <option value="all">{t('allStatuses')}</option>
                <option value="pending">{t('status_pending')}</option>
                <option value="accepted">{t('status_accepted')}</option>
                <option value="revision">{t('status_revision')}</option>
                <option value="rejected">{t('status_rejected')}</option>
              </select>
            )}
          </div>
        )}
      </div>

      {/* TAB: TRACKS (CREATE / EDIT / DELETE) */}
      {tab === 'tracks' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">{t('tracksHeading')}</h2>
            <button
              onClick={() =>
                setEditingTrack({ name_ku: '', name_en: '', description_ku: '', description_en: '' })
              }
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4" />
              {t('addTrack')}
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {data.tracks.map((tr) => (
              <div
                key={tr.id}
                className="flex items-start justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="space-y-1">
                  <div className="font-bold text-slate-900">{tr.name_ku}</div>
                  <div className="text-xs font-medium text-indigo-700" dir="ltr">
                    {tr.name_en}
                  </div>
                  {(tr.description_ku || tr.description_en) && (
                    <p className="text-xs text-slate-500">
                      {lang === 'ku' ? tr.description_ku || tr.description_en : tr.description_en || tr.description_ku}
                    </p>
                  )}
                </div>
                <div className="flex shrink-0 gap-1.5">
                  <button
                    onClick={() => setEditingTrack({ ...tr })}
                    className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-indigo-50 hover:text-indigo-700"
                    title={t('editBtn')}
                  >
                    <Edit3 className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => deleteTrack(tr.id)}
                    className="rounded-lg border border-rose-200 p-2 text-rose-600 hover:bg-rose-50"
                    title={t('deleteBtn')}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB: ABSTRACTS (FULL EDIT / REVIEW / DELETE) */}
      {tab === 'abstracts' && (
        <div className="space-y-4">
          {filteredAbstracts.map((abs) => (
            <div
              key={abs.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${statusBadgeClass(
                        abs.status
                      )}`}
                    >
                      {t(`status_${abs.status}` as const)}
                    </span>
                    <span className="font-mono text-xs text-slate-500">{abs.registration_code}</span>
                    <span className="text-xs font-semibold text-indigo-700">
                      {getTrackName(abs.track)}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-slate-900">{abs.title}</h3>
                  <p className="text-xs text-slate-600">
                    {t('author')}: <strong>{abs.author_name}</strong> ({abs.author_institution})
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {abs.file_path && (
                    <a
                      href={abs.file_path}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <Download className="h-3.5 w-3.5" />
                      PDF/DOC
                    </a>
                  )}
                  <button
                    onClick={() => setEditingAbstract({ ...abs })}
                    className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-indigo-700"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    {t('editBtn')} / {t('reviewAction')}
                  </button>
                  <button
                    onClick={() => deleteAbstract(abs.id)}
                    className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                    title={t('deleteBtn')}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-slate-700">{abs.content}</p>
              {abs.reviewer_notes && (
                <div className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
                  <strong>{t('reviewerNotes')}:</strong> {abs.reviewer_notes}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* TAB: PARTICIPANTS (EDIT / DELETE / QR CHECK-IN) */}
      {tab === 'participants' && (
        <div className="space-y-5">
          <form onSubmit={handleCheckIn} className="rounded-2xl border border-indigo-200 bg-indigo-50/50 p-5">
            <div className="mb-2 flex items-center gap-2 text-sm font-bold text-indigo-950">
              <QrCode className="h-4 w-4 text-indigo-600" />
              {t('qrCheckInTitle')}
            </div>
            <div className="flex flex-wrap gap-2">
              <input
                type="text"
                value={qrInput}
                onChange={(e) => setQrInput(e.target.value)}
                placeholder={t('qrCheckInPlaceholder')}
                className="min-w-[240px] flex-1 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
              />
              <button
                type="submit"
                className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-indigo-700"
              >
                {t('checkInBtn')}
              </button>
            </div>
            {checkInMsg && (
              <div
                className={`mt-3 rounded-lg px-3 py-2 text-xs font-semibold ${
                  checkInMsg.type === 'ok' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                }`}
              >
                {checkInMsg.text}
              </div>
            )}
          </form>

          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
            <table className="w-full text-start text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold text-slate-600">
                <tr>
                  <th className="px-4 py-3 text-start">{t('regCodeLabel')}</th>
                  <th className="px-4 py-3 text-start">{t('fullName')}</th>
                  <th className="px-4 py-3 text-start">{t('institution')}</th>
                  <th className="px-4 py-3 text-start">{t('roleLabel')}</th>
                  <th className="px-4 py-3 text-start">{t('checkInStatus')}</th>
                  <th className="px-4 py-3 text-start">{t('actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredParticipants.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-mono text-xs font-bold text-slate-800" dir="ltr">
                      {p.registration_code}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-bold text-slate-900">{p.full_name}</div>
                      <div className="text-xs text-slate-500" dir="ltr">
                        {p.email}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700">{p.institution}</td>
                    <td className="px-4 py-3 text-xs font-semibold text-indigo-700">
                      {p.role === 'presenter' ? t('roleShortPresenter') : t('roleShortAttendee')}
                    </td>
                    <td className="px-4 py-3">
                      {p.checked_in ? (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600">
                          <CheckCircle2 className="h-4 w-4" />
                          {t('checkedInYes')}
                        </span>
                      ) : (
                        <button
                          onClick={async () => {
                            await fetch('/api/admin/checkin', {
                              method: 'POST',
                              headers: {
                                'Content-Type': 'application/json',
                                Authorization: `Bearer ${token}`,
                              },
                              body: JSON.stringify({ user_id: p.id }),
                            });
                            await loadOverview();
                          }}
                          className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-indigo-50 hover:text-indigo-700"
                        >
                          {t('checkInBtn')}
                        </button>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-1.5">
                        <button
                          onClick={() => setEditingParticipant({ ...p })}
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-indigo-50 hover:text-indigo-700"
                          title={t('editBtn')}
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => deleteParticipant(p.id)}
                          className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                          title={t('deleteBtn')}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB: PAYMENTS (EDIT / APPROVE / REJECT) */}
      {tab === 'payments' && (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full text-start text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold text-slate-600">
              <tr>
                <th className="px-4 py-3 text-start">{t('invoiceNumber')}</th>
                <th className="px-4 py-3 text-start">{t('fullName')}</th>
                <th className="px-4 py-3 text-start">{t('amountDue')}</th>
                <th className="px-4 py-3 text-start">{t('referenceNumber')}</th>
                <th className="px-4 py-3 text-start">{t('paymentStatus')}</th>
                <th className="px-4 py-3 text-start">{t('actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredPayments.map((pay) => (
                <tr key={pay.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-mono text-xs font-bold text-slate-800" dir="ltr">
                    {pay.invoice_number}
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-bold text-slate-900">{pay.full_name}</div>
                    <div className="text-xs text-slate-500">{pay.registration_code}</div>
                  </td>
                  <td className="px-4 py-3 font-bold text-slate-900">${pay.amount}</td>
                  <td className="px-4 py-3 text-xs text-slate-600">
                    <div>{pay.reference_number || '—'}</div>
                    {pay.receipt_file_path && (
                      <a
                        href={pay.receipt_file_path}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-1 inline-flex items-center gap-1 font-semibold text-indigo-600 hover:underline"
                      >
                        <ExternalLink className="h-3 w-3" />
                        {t('viewReceipt')}
                      </a>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${paymentBadgeClass(
                        pay.status
                      )}`}
                    >
                      {t(`pay_${pay.status}` as const)}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1.5">
                      {pay.status !== 'paid' && (
                        <button
                          onClick={() => updatePaymentStatus(pay.id, 'paid')}
                          className="rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-bold text-white hover:bg-emerald-700"
                        >
                          {t('approvePayment')}
                        </button>
                      )}
                      {pay.status === 'pending_verification' && (
                        <button
                          onClick={() => updatePaymentStatus(pay.id, 'rejected')}
                          className="rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-bold text-white hover:bg-rose-700"
                        >
                          {t('rejectPayment')}
                        </button>
                      )}
                      <button
                        onClick={() => setEditingPayment({ ...pay })}
                        className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-indigo-50 hover:text-indigo-700"
                        title={t('editBtn')}
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB: CONFERENCE SETTINGS */}
      {tab === 'settings' && settingsForm && (
        <form
          onSubmit={saveSettings}
          className="max-w-2xl space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <h2 className="text-lg font-bold text-slate-900">{t('adminTabSettings')}</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">{t('confNameKu')}</label>
              <input
                type="text"
                required
                value={settingsForm.conf_name_ku}
                onChange={(e) => setSettingsForm({ ...settingsForm, conf_name_ku: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">{t('confNameEn')}</label>
              <input
                type="text"
                required
                dir="ltr"
                value={settingsForm.conf_name_en}
                onChange={(e) => setSettingsForm({ ...settingsForm, conf_name_en: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">{t('confDateKu')}</label>
              <input
                type="text"
                required
                value={settingsForm.conf_date_ku}
                onChange={(e) => setSettingsForm({ ...settingsForm, conf_date_ku: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">{t('confDateEn')}</label>
              <input
                type="text"
                required
                dir="ltr"
                value={settingsForm.conf_date_en}
                onChange={(e) => setSettingsForm({ ...settingsForm, conf_date_en: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                {t('feePresenterLabel')}
              </label>
              <input
                type="number"
                min={0}
                required
                value={settingsForm.fee_presenter}
                onChange={(e) =>
                  setSettingsForm({ ...settingsForm, fee_presenter: Number(e.target.value) })
                }
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                {t('feeAttendeeLabel')}
              </label>
              <input
                type="number"
                min={0}
                required
                value={settingsForm.fee_attendee}
                onChange={(e) =>
                  setSettingsForm({ ...settingsForm, fee_attendee: Number(e.target.value) })
                }
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-60"
          >
            {saving ? t('loading') : t('saveChanges')}
          </button>
        </form>
      )}

      {/* MODAL 1: CREATE / EDIT TRACK */}
      {editingTrack && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">
                {editingTrack.id ? t('editTrack') : t('addTrack')}
              </h3>
              <button onClick={() => setEditingTrack(null)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={saveTrack} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">{t('trackNameKu')} *</label>
                <input
                  type="text"
                  required
                  value={editingTrack.name_ku || ''}
                  onChange={(e) => setEditingTrack({ ...editingTrack, name_ku: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">{t('trackNameEn')} *</label>
                <input
                  type="text"
                  required
                  dir="ltr"
                  value={editingTrack.name_en || ''}
                  onChange={(e) => setEditingTrack({ ...editingTrack, name_en: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">{t('trackDescKu')}</label>
                <input
                  type="text"
                  value={editingTrack.description_ku || ''}
                  onChange={(e) => setEditingTrack({ ...editingTrack, description_ku: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">{t('trackDescEn')}</label>
                <input
                  type="text"
                  dir="ltr"
                  value={editingTrack.description_en || ''}
                  onChange={(e) => setEditingTrack({ ...editingTrack, description_en: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingTrack(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700"
                >
                  {t('cancel')}
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-bold text-white hover:bg-indigo-700"
                >
                  {saving ? t('loading') : t('saveChanges')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: FULL EDIT & REVIEW ABSTRACT */}
      {editingAbstract && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">
                {t('editBtn')} / {t('reviewAction')}
              </h3>
              <button onClick={() => setEditingAbstract(null)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={saveAbstract} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">{t('abstractTitle')}</label>
                <input
                  type="text"
                  required
                  value={editingAbstract.title}
                  onChange={(e) => setEditingAbstract({ ...editingAbstract, title: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">{t('trackLabel')}</label>
                  <select
                    value={editingAbstract.track}
                    onChange={(e) => setEditingAbstract({ ...editingAbstract, track: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    {data.tracks.map((tr) => (
                      <option key={tr.id} value={tr.slug}>
                        {lang === 'ku' ? tr.name_ku : tr.name_en}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">{t('abstractStatus')}</label>
                  <select
                    value={editingAbstract.status}
                    onChange={(e) =>
                      setEditingAbstract({ ...editingAbstract, status: e.target.value as AbstractStatus })
                    }
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold"
                  >
                    <option value="pending">{t('status_pending')}</option>
                    <option value="accepted">{t('status_accepted')}</option>
                    <option value="revision">{t('status_revision')}</option>
                    <option value="rejected">{t('status_rejected')}</option>
                  </select>
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">{t('keywords')}</label>
                  <input
                    type="text"
                    value={editingAbstract.keywords}
                    onChange={(e) => setEditingAbstract({ ...editingAbstract, keywords: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">{t('coAuthors')}</label>
                  <input
                    type="text"
                    value={editingAbstract.co_authors}
                    onChange={(e) => setEditingAbstract({ ...editingAbstract, co_authors: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">{t('abstractContent')}</label>
                <textarea
                  rows={5}
                  required
                  value={editingAbstract.content}
                  onChange={(e) => setEditingAbstract({ ...editingAbstract, content: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 p-3 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">{t('reviewerNotes')}</label>
                <textarea
                  rows={2}
                  value={editingAbstract.reviewer_notes}
                  onChange={(e) => setEditingAbstract({ ...editingAbstract, reviewer_notes: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 p-3 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingAbstract(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700"
                >
                  {t('cancel')}
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-bold text-white hover:bg-indigo-700"
                >
                  {saving ? t('loading') : t('saveChanges')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: EDIT PARTICIPANT */}
      {editingParticipant && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">{t('editParticipant')}</h3>
              <button onClick={() => setEditingParticipant(null)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={saveParticipant} className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">{t('fullName')}</label>
                <input
                  type="text"
                  required
                  value={editingParticipant.full_name}
                  onChange={(e) => setEditingParticipant({ ...editingParticipant, full_name: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">{t('email')}</label>
                  <input
                    type="email"
                    required
                    dir="ltr"
                    value={editingParticipant.email}
                    onChange={(e) => setEditingParticipant({ ...editingParticipant, email: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">{t('phone')}</label>
                  <input
                    type="text"
                    value={editingParticipant.phone}
                    onChange={(e) => setEditingParticipant({ ...editingParticipant, phone: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">{t('institution')}</label>
                  <input
                    type="text"
                    value={editingParticipant.institution}
                    onChange={(e) => setEditingParticipant({ ...editingParticipant, institution: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">{t('academicTitle')}</label>
                  <input
                    type="text"
                    value={editingParticipant.academic_title}
                    onChange={(e) => setEditingParticipant({ ...editingParticipant, academic_title: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">{t('roleLabel')}</label>
                  <select
                    value={editingParticipant.role}
                    onChange={(e) =>
                      setEditingParticipant({ ...editingParticipant, role: e.target.value as 'presenter' | 'attendee' })
                    }
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    <option value="presenter">{t('roleShortPresenter')}</option>
                    <option value="attendee">{t('roleShortAttendee')}</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">{t('trackLabel')}</label>
                  <select
                    value={editingParticipant.track}
                    onChange={(e) => setEditingParticipant({ ...editingParticipant, track: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    {data.tracks.map((tr) => (
                      <option key={tr.id} value={tr.slug}>
                        {lang === 'ku' ? tr.name_ku : tr.name_en}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <label className="flex items-center gap-2 pt-1 text-sm font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={Boolean(editingParticipant.checked_in)}
                  onChange={(e) =>
                    setEditingParticipant({ ...editingParticipant, checked_in: e.target.checked ? 1 : 0 })
                  }
                  className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                />
                {t('checkedInYes')}
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingParticipant(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700"
                >
                  {t('cancel')}
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-bold text-white hover:bg-indigo-700"
                >
                  {saving ? t('loading') : t('saveChanges')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 4: EDIT PAYMENT */}
      {editingPayment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">{t('editPayment')}</h3>
              <button onClick={() => setEditingPayment(null)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={savePayment} className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">{t('amountDue')} (USD)</label>
                <input
                  type="number"
                  min={0}
                  required
                  value={editingPayment.amount}
                  onChange={(e) => setEditingPayment({ ...editingPayment, amount: Number(e.target.value) })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">{t('paymentMethod')}</label>
                <input
                  type="text"
                  value={editingPayment.method}
                  onChange={(e) => setEditingPayment({ ...editingPayment, method: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">{t('referenceNumber')}</label>
                <input
                  type="text"
                  value={editingPayment.reference_number}
                  onChange={(e) => setEditingPayment({ ...editingPayment, reference_number: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">{t('paymentStatus')}</label>
                <select
                  value={editingPayment.status}
                  onChange={(e) =>
                    setEditingPayment({ ...editingPayment, status: e.target.value as PaymentStatus })
                  }
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold"
                >
                  <option value="unpaid">{t('pay_unpaid')}</option>
                  <option value="pending_verification">{t('pay_pending_verification')}</option>
                  <option value="paid">{t('pay_paid')}</option>
                  <option value="rejected">{t('pay_rejected')}</option>
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingPayment(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700"
                >
                  {t('cancel')}
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-bold text-white hover:bg-indigo-700"
                >
                  {saving ? t('loading') : t('saveChanges')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
