import { DatabaseSync } from 'node:sqlite';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dataDir = path.join(__dirname, '..', 'data');

if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, 'conference.db');
export const db = new DatabaseSync(dbPath);

db.exec('PRAGMA foreign_keys = ON;');

db.exec(`
  CREATE TABLE IF NOT EXISTS tracks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT UNIQUE NOT NULL,
    name_ku TEXT NOT NULL,
    name_en TEXT NOT NULL,
    description_ku TEXT NOT NULL DEFAULT '',
    description_en TEXT NOT NULL DEFAULT '',
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    registration_code TEXT UNIQUE NOT NULL,
    full_name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    phone TEXT NOT NULL DEFAULT '',
    institution TEXT NOT NULL DEFAULT '',
    academic_title TEXT NOT NULL DEFAULT '',
    role TEXT NOT NULL DEFAULT 'presenter',
    track TEXT NOT NULL DEFAULT 'ai_data',
    checked_in INTEGER NOT NULL DEFAULT 0,
    checked_in_at TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS abstracts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    track TEXT NOT NULL,
    keywords TEXT NOT NULL DEFAULT '',
    co_authors TEXT NOT NULL DEFAULT '',
    content TEXT NOT NULL,
    word_count INTEGER NOT NULL DEFAULT 0,
    file_name TEXT,
    file_path TEXT,
    status TEXT NOT NULL DEFAULT 'pending',
    reviewer_notes TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS payments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    invoice_number TEXT UNIQUE NOT NULL,
    amount INTEGER NOT NULL,
    currency TEXT NOT NULL DEFAULT 'USD',
    method TEXT NOT NULL DEFAULT '',
    reference_number TEXT NOT NULL DEFAULT '',
    receipt_file_name TEXT,
    receipt_file_path TEXT,
    status TEXT NOT NULL DEFAULT 'unpaid',
    paid_at TEXT,
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
`);

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password, storedHash) {
  const [salt, key] = storedHash.split(':');
  if (!salt || !key) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(key, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

const TOKEN_SECRET = process.env.CONF_SECRET || 'conf-2026-local-secret-key-change-in-prod';

export function signToken(payload) {
  const data = Buffer.from(JSON.stringify({ ...payload, iat: Date.now() })).toString('base64url');
  const sig = crypto.createHmac('sha256', TOKEN_SECRET).update(data).digest('base64url');
  return `${data}.${sig}`;
}

export function verifyToken(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [data, sig] = parts;
  const expected = crypto.createHmac('sha256', TOKEN_SECRET).update(data).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    return JSON.parse(Buffer.from(data, 'base64url').toString('utf8'));
  } catch {
    return null;
  }
}

export function generateRegCode() {
  const random = Math.floor(1000 + Math.random() * 9000);
  return `CONF-2026-${random}`;
}

export function generateInvoiceNumber() {
  const random = Math.floor(10000 + Math.random() * 90000);
  return `INV-2026-${random}`;
}

export function getSettingsMap() {
  const rows = db.prepare('SELECT key, value FROM settings').all();
  const map = {};
  for (const r of rows) map[r.key] = r.value;
  return {
    conf_name_ku: map.conf_name_ku || 'کۆنفرانسی نێودەوڵەتی زانست و داهێنان ٢٠٢٦',
    conf_name_en: map.conf_name_en || 'International Science & Innovation Conference 2026',
    conf_date_ku: map.conf_date_ku || '١٥ - ١٧ی ئایاری ٢٠٢٦ • هەولێر، کوردستان',
    conf_date_en: map.conf_date_en || 'May 15 - 17, 2026 • Erbil, Kurdistan',
    fee_presenter: Number(map.fee_presenter ?? 100),
    fee_attendee: Number(map.fee_attendee ?? 50),
  };
}

export function feeForRole(role) {
  const s = getSettingsMap();
  return role === 'presenter' ? s.fee_presenter : s.fee_attendee;
}

function seedTracksAndSettings() {
  const trackCount = db.prepare('SELECT COUNT(*) as count FROM tracks').get();
  if (!trackCount || trackCount.count === 0) {
    const insertTrack = db.prepare(
      `INSERT INTO tracks (slug, name_ku, name_en, sort_order) VALUES (?, ?, ?, ?)`
    );
    const defaults = [
      ['ai_data', 'زیرەکی دەستکرد و زانستی داتا', 'Artificial Intelligence & Data Science', 1],
      ['renewable_energy', 'وزەی نوێبووەوە و ژینگە', 'Renewable Energy & Sustainability', 2],
      ['cybersecurity', 'ئاسایشی ئەلیکترۆنی و تۆڕەکان', 'Cybersecurity & Networks', 3],
      ['health_sciences', 'زانستە پزیشکی و تەندروستییەکان', 'Medical & Health Sciences', 4],
      ['education_tech', 'تەکنەلۆژیای پەروەردە و فێرکردن', 'Educational Technology', 5],
    ];
    for (const row of defaults) insertTrack.run(...row);
  }

  const settingCount = db.prepare('SELECT COUNT(*) as count FROM settings').get();
  if (!settingCount || settingCount.count === 0) {
    const insertSetting = db.prepare(`INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)`);
    insertSetting.run('conf_name_ku', 'کۆنفرانسی نێودەوڵەتی زانست و داهێنان ٢٠٢٦');
    insertSetting.run('conf_name_en', 'International Science & Innovation Conference 2026');
    insertSetting.run('conf_date_ku', '١٥ - ١٧ی ئایاری ٢٠٢٦ • هەولێر، کوردستان');
    insertSetting.run('conf_date_en', 'May 15 - 17, 2026 • Erbil, Kurdistan');
    insertSetting.run('fee_presenter', '100');
    insertSetting.run('fee_attendee', '50');
  }
}

function seedUsers() {
  const countRow = db.prepare('SELECT COUNT(*) as count FROM users').get();
  if (countRow && countRow.count > 0) return;

  const insertUser = db.prepare(`
    INSERT INTO users (registration_code, full_name, email, password_hash, phone, institution, academic_title, role, track, checked_in, checked_in_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertAbstract = db.prepare(`
    INSERT INTO abstracts (user_id, title, track, keywords, co_authors, content, word_count, status, reviewer_notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertPayment = db.prepare(`
    INSERT INTO payments (user_id, invoice_number, amount, currency, method, reference_number, status, paid_at)
    VALUES (?, ?, ?, 'USD', ?, ?, ?, ?)
  `);

  insertUser.run(
    'CONF-2026-0001',
    'د. ئارام کەریم (Admin)',
    'admin@conference.org',
    hashPassword('admin123'),
    '+964 750 111 2233',
    'زانکۆی سەلاحەدین - هەولێر',
    'پرۆفیسۆر / سەرۆکی لیژنە',
    'admin',
    'ai_data',
    1,
    new Date().toISOString()
  );

  const res1 = insertUser.run(
    'CONF-2026-1024',
    'د. سارا محەمەد ئەحمەد',
    'sara@university.edu',
    hashPassword('demo123'),
    '+964 770 234 5678',
    'زانکۆی سلێمانی',
    'مامۆستای یاریدەدەر',
    'presenter',
    'ai_data',
    1,
    new Date().toISOString()
  );
  const saraId = Number(res1.lastInsertRowid);
  const saraAbstract =
    'ئەم توێژینەوەیە شێوازێکی نوێی زیرەکی دەستکرد پێشکەش دەکات بۆ شیکردنەوەی دەقی کوردی سۆرانی لە بواری پەروەردە و توێژینەوەی زانستیدا. ئەنجامەکان دەریدەخەن کە مۆدێلە پێشنیارکراوەکە وردبینی لە پۆلێنکردنی دەقە ئەکادیمییەکاندا بە ڕێژەی ٩٤٪ زیاد دەکات و یارمەتی توێژەران دەدات بۆ گەڕان و پۆلێنکردنی خێراتری سەرچاوە زانستییەکان.';
  insertAbstract.run(
    saraId,
    'بەکارهێنانی مۆدێلەکانی زمان بۆ شیکردنەوەی دەقی زانستی کوردی',
    'ai_data',
    'زیرەکی دەستکرد, NLP, زمانی کوردی, فێربوونی ئامێر',
    'د. هێمن عەلی، م. لانە فەرهاد',
    saraAbstract,
    saraAbstract.trim().split(/\s+/).length,
    'accepted',
    'توێژینەوەیەکی زۆر بەهێز و ئەکادیمییە. پەسەندکرا بۆ پێشکەشکردن لە پانێڵی یەکەم.'
  );
  insertPayment.run(
    saraId,
    'INV-2026-44102',
    100,
    'card',
    'TXN-8841209',
    'paid',
    new Date().toISOString()
  );

  const res2 = insertUser.run(
    'CONF-2026-1088',
    'کاروان عومەر ساڵح',
    'karwan@research.org',
    hashPassword('demo123'),
    '+964 750 888 9900',
    'زانکۆی دهۆک',
    'خوێندکاری دکتۆرا',
    'presenter',
    'renewable_energy',
    0,
    null
  );
  const karwanId = Number(res2.lastInsertRowid);
  const karwanAbstract =
    'This study investigates the optimization of hybrid solar-wind microgrids tailored for arid and semi-arid regions in Kurdistan. By integrating predictive weather modeling with battery storage scheduling, the proposed control strategy reduces peak grid dependency by 38% while maintaining voltage stability across seasonal demand fluctuations.';
  insertAbstract.run(
    karwanId,
    'Optimization of Hybrid Solar-Wind Microgrids for Sustainable Campus Energy',
    'renewable_energy',
    'Solar Energy, Microgrid, Sustainability, Optimization',
    'Dr. Rebaz Hassan',
    karwanAbstract,
    karwanAbstract.trim().split(/\s+/).length,
    'pending',
    ''
  );
  insertPayment.run(
    karwanId,
    'INV-2026-44189',
    100,
    'bank_transfer',
    'FIB-992014',
    'pending_verification',
    null
  );

  const res3 = insertUser.run(
    'CONF-2026-1105',
    'دانا ڕەشید قادر',
    'dana@tech.krd',
    hashPassword('demo123'),
    '+964 771 456 7890',
    'سەنتەری داهێنانی تەکنەلۆژی',
    'ئەندازیاری نەرمەکاڵا',
    'attendee',
    'cybersecurity',
    0,
    null
  );
  const danaId = Number(res3.lastInsertRowid);
  insertPayment.run(danaId, 'INV-2026-44210', 50, '', '', 'unpaid', null);
}

seedTracksAndSettings();
seedUsers();
