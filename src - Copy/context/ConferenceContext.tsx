import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { ConferenceSettings, ConferenceTrack } from '../types';
import { useLang } from './LanguageContext';

interface ConferenceContextValue {
  tracks: ConferenceTrack[];
  settings: ConferenceSettings;
  refreshConference: () => Promise<void>;
  getTrackName: (slug: string) => string;
}

const defaultSettings: ConferenceSettings = {
  conf_name_ku: 'کۆنفرانسی نێودەوڵەتی زانست و داهێنان ٢٠٢٦',
  conf_name_en: 'International Science & Innovation Conference 2026',
  conf_date_ku: '١٥ - ١٧ی ئایاری ٢٠٢٦ • هەولێر، کوردستان',
  conf_date_en: 'May 15 - 17, 2026 • Erbil, Kurdistan',
  fee_presenter: 100,
  fee_attendee: 50,
};

const ConferenceContext = createContext<ConferenceContextValue | null>(null);

export function ConferenceProvider({ children }: { children: React.ReactNode }) {
  const { lang } = useLang();
  const [tracks, setTracks] = useState<ConferenceTrack[]>([]);
  const [settings, setSettings] = useState<ConferenceSettings>(defaultSettings);

  const refreshConference = useCallback(async () => {
    try {
      const [tracksRes, settingsRes] = await Promise.all([
        fetch('/api/tracks'),
        fetch('/api/settings'),
      ]);
      if (tracksRes.ok) {
        const td = await tracksRes.json();
        setTracks(td.tracks || []);
      }
      if (settingsRes.ok) {
        const sd = await settingsRes.json();
        if (sd.settings) setSettings(sd.settings);
      }
    } catch (err) {
      console.error('Failed to load conference metadata:', err);
    }
  }, []);

  useEffect(() => {
    refreshConference();
  }, [refreshConference]);

  const getTrackName = useCallback(
    (slug: string) => {
      const found = tracks.find((tr) => tr.slug === slug);
      if (!found) return slug;
      return lang === 'ku' ? found.name_ku : found.name_en;
    },
    [tracks, lang]
  );

  return (
    <ConferenceContext.Provider value={{ tracks, settings, refreshConference, getTrackName }}>
      {children}
    </ConferenceContext.Provider>
  );
}

export function useConference() {
  const ctx = useContext(ConferenceContext);
  if (!ctx) throw new Error('useConference must be used inside ConferenceProvider');
  return ctx;
}
