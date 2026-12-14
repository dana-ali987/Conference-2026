export type Lang = 'ku' | 'en';

export type UserRole = 'attendee' | 'presenter' | 'admin';

export type TrackKey = string;

export interface ConferenceTrack {
  id: number;
  slug: string;
  name_ku: string;
  name_en: string;
  description_ku: string;
  description_en: string;
  sort_order: number;
}

export interface ConferenceSettings {
  conf_name_ku: string;
  conf_name_en: string;
  conf_date_ku: string;
  conf_date_en: string;
  fee_presenter: number;
  fee_attendee: number;
}

export type AbstractStatus = 'pending' | 'accepted' | 'revision' | 'rejected';

export type PaymentStatus = 'unpaid' | 'pending_verification' | 'paid' | 'rejected';

export interface User {
  id: number;
  registration_code: string;
  full_name: string;
  email: string;
  phone: string;
  institution: string;
  academic_title: string;
  role: UserRole;
  track: TrackKey;
  checked_in: number;
  checked_in_at: string | null;
  created_at: string;
}

export interface AbstractItem {
  id: number;
  user_id: number;
  title: string;
  track: TrackKey;
  keywords: string;
  co_authors: string;
  content: string;
  word_count: number;
  file_name: string | null;
  file_path: string | null;
  status: AbstractStatus;
  reviewer_notes: string;
  created_at: string;
  updated_at: string;
  author_name?: string;
  author_email?: string;
  author_institution?: string;
  registration_code?: string;
}

export interface Payment {
  id: number;
  user_id: number;
  invoice_number: string;
  amount: number;
  currency: string;
  method: string;
  reference_number: string;
  receipt_file_name: string | null;
  receipt_file_path: string | null;
  status: PaymentStatus;
  paid_at: string | null;
  updated_at: string;
  full_name?: string;
  email?: string;
  registration_code?: string;
  role?: UserRole;
}

export interface AdminParticipant extends User {
  payment_status: PaymentStatus | null;
  payment_amount: number | null;
  invoice_number: string | null;
}

export interface AdminStats {
  totalParticipants: number;
  presenters: number;
  attendees: number;
  checkedIn: number;
  totalAbstracts: number;
  pendingAbstracts: number;
  acceptedAbstracts: number;
  paidRevenue: number;
  pendingPayments: number;
}

export interface AdminOverview {
  stats: AdminStats;
  participants: AdminParticipant[];
  abstracts: AbstractItem[];
  payments: Payment[];
  tracks: ConferenceTrack[];
  settings: ConferenceSettings;
}
