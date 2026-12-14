import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Edit3,
  FileText,
  MessageSquare,
  Plus,
  Upload,
} from 'lucide-react';
import { useLang } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { useConference } from '../context/ConferenceContext';
import type { AbstractItem, AbstractStatus, TrackKey } from '../types';

export function statusBadgeClass(status: AbstractStatus) {
  switch (status) {
    case 'accepted':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'revision':
      return 'bg-amber-50 text-amber-700 border-amber-200';
    case 'rejected':
      return 'bg-rose-50 text-rose-700 border-rose-200';
    default:
      return 'bg-sky-50 text-sky-700 border-sky-200';
  }
}

export function AbstractTab() {
  const { lang, t } = useLang();
  const { token, user, abstracts, refreshProfile } = useAuth();
  const { tracks, getTrackName } = useConference();

  const [showForm, setShowForm] = useState(abstracts.length === 0);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [title, setTitle] = useState('');
  const [track, setTrack] = useState<TrackKey>(user?.track || 'ai_data');
  const [keywords, setKeywords] = useState('');
  const [coAuthors, setCoAuthors] = useState('');
  const [content, setContent] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const words = content.trim() ? content.trim().split(/\s+/).filter(Boolean).length : 0;

  const startNew = () => {
    setEditingId(null);
    setTitle('');
    setTrack(user?.track || 'ai_data');
    setKeywords('');
    setCoAuthors('');
    setContent('');
    setFile(null);
    setError('');
    setSuccess('');
    setShowForm(true);
  };

  const startEdit = (item: AbstractItem) => {
    setEditingId(item.id);
    setTitle(item.title);
    setTrack(item.track);
    setKeywords(item.keywords);
    setCoAuthors(item.co_authors);
    setContent(item.content);
    setFile(null);
    setError('');
    setSuccess('');
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSaving(true);
    try {
      const formData = new FormData();
      formData.append('title', title);
      formData.append('track', track);
      formData.append('keywords', keywords);
      formData.append('co_authors', coAuthors);
      formData.append('content', content);
      if (file) formData.append('file', file);

      const url = editingId ? `/api/abstracts/${editingId}` : '/api/abstracts';
      const method = editingId ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save abstract');

      await refreshProfile();
      setSuccess(t('savedSuccess'));
      setShowForm(false);
      setEditingId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error submitting abstract');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold text-slate-900">{t('tabAbstracts')}</h2>
        {!showForm && (
          <button
            onClick={startNew}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            {t('submitNewAbstract')}
          </button>
        )}
      </div>

      {success && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {success}
        </div>
      )}

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-slate-900">
              {editingId ? t('editAbstract') : t('submitNewAbstract')}
            </h3>
            {abstracts.length > 0 && (
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="text-xs font-semibold text-slate-500 hover:text-slate-800"
              >
                {t('cancel')}
              </button>
            )}
          </div>

          {error && (
            <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {error}
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">{t('abstractTitle')} *</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">{t('trackLabel')}</label>
              <select
                value={track}
                onChange={(e) => setTrack(e.target.value as TrackKey)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
              >
                {tracks.map((tr) => (
                  <option key={tr.id} value={tr.slug}>
                    {lang === 'ku' ? tr.name_ku : tr.name_en}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">{t('coAuthors')}</label>
              <input
                type="text"
                value={coAuthors}
                onChange={(e) => setCoAuthors(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">{t('keywords')} *</label>
            <input
              type="text"
              required
              value={keywords}
              onChange={(e) => setKeywords(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-700">{t('abstractContent')} *</label>
              <span
                className={`text-xs font-semibold ${
                  words > 500 ? 'text-rose-600' : words >= 30 ? 'text-emerald-600' : 'text-slate-500'
                }`}
              >
                {t('wordCount')}: {words} / 500
              </span>
            </div>
            <textarea
              required
              rows={6}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="w-full rounded-xl border border-slate-300 p-3.5 text-sm leading-relaxed focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">{t('attachFile')}</label>
            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-4 text-sm text-slate-600 transition hover:border-indigo-400 hover:bg-indigo-50/40">
              <Upload className="h-4 w-4 text-indigo-600" />
              <span>{file ? file.name : 'PDF, DOC, DOCX (Max 10MB)'}</span>
              <input
                type="file"
                accept=".pdf,.doc,.docx"
                className="hidden"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
              />
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            {abstracts.length > 0 && (
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                {t('cancel')}
              </button>
            )}
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60"
            >
              {saving ? t('loading') : editingId ? t('updateAbstract') : t('saveAbstract')}
            </button>
          </div>
        </form>
      )}

      {/* List of Submitted Abstracts */}
      {abstracts.length === 0 && !showForm ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-slate-500">
          <FileText className="mx-auto mb-3 h-10 w-10 text-slate-300" />
          <p className="text-sm font-medium">{t('noAbstractYet')}</p>
        </div>
      ) : (
        <div className="space-y-4">
          {abstracts.map((item) => (
            <div key={item.id} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <span
                    className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-bold ${statusBadgeClass(
                      item.status
                    )}`}
                  >
                    {t(`status_${item.status}` as const)}
                  </span>
                  <h3 className="mt-2 text-lg font-bold text-slate-900">{item.title}</h3>
                  <div className="mt-1 flex flex-wrap gap-3 text-xs text-slate-500">
                    <span>{getTrackName(item.track)}</span>
                    <span>•</span>
                    <span>
                      {t('wordCount')}: {item.word_count}
                    </span>
                    {item.co_authors && (
                      <>
                        <span>•</span>
                        <span>{item.co_authors}</span>
                      </>
                    )}
                  </div>
                </div>

                {(item.status === 'pending' || item.status === 'revision') && (
                  <button
                    onClick={() => startEdit(item)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    {t('editAbstract')}
                  </button>
                )}
              </div>

              <p className="mt-4 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
                {item.content}
              </p>

              {item.keywords && (
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {item.keywords.split(',').map((kw, i) => (
                    <span
                      key={i}
                      className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700"
                    >
                      #{kw.trim()}
                    </span>
                  ))}
                </div>
              )}

              {item.file_path && (
                <div className="mt-4">
                  <a
                    href={item.file_path}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                  >
                    <Download className="h-3.5 w-3.5" />
                    {t('downloadAttachment')}: {item.file_name}
                  </a>
                </div>
              )}

              {item.reviewer_notes && (
                <div className="mt-4 rounded-xl border border-indigo-100 bg-indigo-50/60 p-4">
                  <div className="mb-1 flex items-center gap-1.5 text-xs font-bold text-indigo-900">
                    <MessageSquare className="h-3.5 w-3.5" />
                    {t('reviewerNotes')}
                  </div>
                  <p className="text-sm text-indigo-950">{item.reviewer_notes}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
