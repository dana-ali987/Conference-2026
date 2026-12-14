import express from 'express';
import cors from 'cors';
import multer from 'multer';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  db,
  hashPassword,
  verifyPassword,
  signToken,
  verifyToken,
  generateRegCode,
  generateInvoiceNumber,
  getSettingsMap,
  feeForRole,
} from './db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.join(__dirname, '..');
const uploadsDir = path.join(rootDir, 'uploads');

if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json({ limit: '5mb' }));
app.use('/uploads', express.static(uploadsDir));

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadsDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const safeName = `${Date.now()}-${Math.round(Math.random() * 1e6)}${ext}`;
    cb(null, safeName);
  },
});

const uploadAbstractFile = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ['.pdf', '.doc', '.docx'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowed.includes(ext)) cb(null, true);
    else cb(new Error('Only PDF, DOC, and DOCX files are allowed'));
  },
});

const uploadReceiptFile = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ['.pdf', '.png', '.jpg', '.jpeg', '.webp'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowed.includes(ext)) cb(null, true);
    else cb(new Error('Only PDF or image files are allowed for receipts'));
  },
});

function sanitizeUser(user) {
  if (!user) return null;
  const { password_hash, ...safe } = user;
  return safe;
}

function authMiddleware(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  const payload = verifyToken(token);
  if (!payload || !payload.id) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(payload.id);
  if (!user) {
    return res.status(401).json({ error: 'User not found' });
  }
  req.user = user;
  next();
}

function adminMiddleware(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' });
  }
  next();
}

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, time: new Date().toISOString() });
});

// Public: Conference Tracks & Settings
app.get('/api/tracks', (_req, res) => {
  const tracks = db.prepare('SELECT * FROM tracks ORDER BY sort_order ASC, id ASC').all();
  res.json({ tracks });
});

app.get('/api/settings', (_req, res) => {
  res.json({ settings: getSettingsMap() });
});

// Auth: Register
app.post('/api/auth/register', (req, res) => {
  try {
    const {
      full_name,
      email,
      password,
      phone = '',
      institution = '',
      academic_title = '',
      role = 'presenter',
      track = '',
    } = req.body || {};

    if (!full_name || !email || !password) {
      return res.status(400).json({ error: 'Full name, email, and password are required' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(normalizedEmail);
    if (existing) {
      return res.status(409).json({ error: 'Email is already registered' });
    }

    const firstTrack = db.prepare('SELECT slug FROM tracks ORDER BY sort_order ASC, id ASC LIMIT 1').get();
    const safeTrack = track || firstTrack?.slug || 'ai_data';
    const safeRole = role === 'attendee' ? 'attendee' : 'presenter';

    let regCode = generateRegCode();
    while (db.prepare('SELECT id FROM users WHERE registration_code = ?').get(regCode)) {
      regCode = generateRegCode();
    }

    const result = db
      .prepare(
        `INSERT INTO users (registration_code, full_name, email, password_hash, phone, institution, academic_title, role, track)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        regCode,
        full_name.trim(),
        normalizedEmail,
        hashPassword(password),
        phone.trim(),
        institution.trim(),
        academic_title.trim(),
        safeRole,
        safeTrack
      );

    const userId = Number(result.lastInsertRowid);

    let invNum = generateInvoiceNumber();
    while (db.prepare('SELECT id FROM payments WHERE invoice_number = ?').get(invNum)) {
      invNum = generateInvoiceNumber();
    }
    db.prepare(
      `INSERT INTO payments (user_id, invoice_number, amount, currency, status)
       VALUES (?, ?, ?, 'USD', 'unpaid')`
    ).run(userId, invNum, feeForRole(safeRole));

    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
    const token = signToken({ id: user.id, role: user.role });

    res.status(201).json({ token, user: sanitizeUser(user) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Registration failed' });
  }
});

// Auth: Login
app.post('/api/auth/login', (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }
    const normalizedEmail = String(email).trim().toLowerCase();
    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(normalizedEmail);
    if (!user || !verifyPassword(password, user.password_hash)) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }
    const token = signToken({ id: user.id, role: user.role });
    res.json({ token, user: sanitizeUser(user) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Login failed' });
  }
});

// Auth: Current user profile + abstract + payment
app.get('/api/auth/me', authMiddleware, (req, res) => {
  const abstracts = db
    .prepare('SELECT * FROM abstracts WHERE user_id = ? ORDER BY created_at DESC')
    .all(req.user.id);
  const payment = db.prepare('SELECT * FROM payments WHERE user_id = ?').get(req.user.id) || null;
  res.json({
    user: sanitizeUser(req.user),
    abstracts,
    payment,
  });
});

// Participant: Submit abstract
app.post('/api/abstracts', authMiddleware, uploadAbstractFile.single('file'), (req, res) => {
  try {
    const { title, track, keywords = '', co_authors = '', content } = req.body || {};
    if (!title || !content) {
      return res.status(400).json({ error: 'Abstract title and content are required' });
    }
    const words = String(content).trim().split(/\s+/).filter(Boolean).length;
    const fileName = req.file ? req.file.originalname : null;
    const filePath = req.file ? `/uploads/${req.file.filename}` : null;

    const result = db
      .prepare(
        `INSERT INTO abstracts (user_id, title, track, keywords, co_authors, content, word_count, file_name, file_path, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')`
      )
      .run(
        req.user.id,
        title.trim(),
        track || req.user.track || 'ai_data',
        keywords.trim(),
        co_authors.trim(),
        content.trim(),
        words,
        fileName,
        filePath
      );

    if (req.user.role === 'attendee') {
      db.prepare("UPDATE users SET role = 'presenter' WHERE id = ?").run(req.user.id);
      db.prepare("UPDATE payments SET amount = ? WHERE user_id = ? AND status = 'unpaid'").run(
        feeForRole('presenter'),
        req.user.id
      );
    }

    const created = db.prepare('SELECT * FROM abstracts WHERE id = ?').get(Number(result.lastInsertRowid));
    res.status(201).json({ abstract: created });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message || 'Failed to submit abstract' });
  }
});

// Participant: Edit / Resubmit abstract
app.put('/api/abstracts/:id', authMiddleware, uploadAbstractFile.single('file'), (req, res) => {
  try {
    const abstractId = Number(req.params.id);
    const existing = db.prepare('SELECT * FROM abstracts WHERE id = ? AND user_id = ?').get(abstractId, req.user.id);
    if (!existing) {
      return res.status(404).json({ error: 'Abstract not found' });
    }
    const { title, track, keywords = '', co_authors = '', content } = req.body || {};
    if (!title || !content) {
      return res.status(400).json({ error: 'Title and content are required' });
    }
    const words = String(content).trim().split(/\s+/).filter(Boolean).length;
    const fileName = req.file ? req.file.originalname : existing.file_name;
    const filePath = req.file ? `/uploads/${req.file.filename}` : existing.file_path;

    db.prepare(
      `UPDATE abstracts
       SET title = ?, track = ?, keywords = ?, co_authors = ?, content = ?, word_count = ?,
           file_name = ?, file_path = ?, status = 'pending', updated_at = datetime('now')
       WHERE id = ?`
    ).run(
      title.trim(),
      track || existing.track,
      keywords.trim(),
      co_authors.trim(),
      content.trim(),
      words,
      fileName,
      filePath,
      abstractId
    );

    const updated = db.prepare('SELECT * FROM abstracts WHERE id = ?').get(abstractId);
    res.json({ abstract: updated });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message || 'Failed to update abstract' });
  }
});

// Participant: Submit payment
app.post('/api/payments/submit', authMiddleware, uploadReceiptFile.single('receipt'), (req, res) => {
  try {
    const { method = 'card', reference_number = '' } = req.body || {};
    const payment = db.prepare('SELECT * FROM payments WHERE user_id = ?').get(req.user.id);
    if (!payment) {
      return res.status(404).json({ error: 'Invoice not found' });
    }

    const receiptName = req.file ? req.file.originalname : payment.receipt_file_name;
    const receiptPath = req.file ? `/uploads/${req.file.filename}` : payment.receipt_file_path;

    if (method === 'card') {
      const txn = reference_number.trim() || `TXN-${Math.floor(1000000 + Math.random() * 9000000)}`;
      db.prepare(
        `UPDATE payments
         SET method = 'card', reference_number = ?, status = 'paid', paid_at = datetime('now'), updated_at = datetime('now')
         WHERE id = ?`
      ).run(txn, payment.id);
    } else {
      const ref = reference_number.trim() || `REF-${Math.floor(100000 + Math.random() * 900000)}`;
      db.prepare(
        `UPDATE payments
         SET method = ?, reference_number = ?, receipt_file_name = ?, receipt_file_path = ?,
             status = 'pending_verification', updated_at = datetime('now')
         WHERE id = ?`
      ).run(method, ref, receiptName, receiptPath, payment.id);
    }

    const updated = db.prepare('SELECT * FROM payments WHERE id = ?').get(payment.id);
    res.json({ payment: updated });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message || 'Payment submission failed' });
  }
});

// ===================== ADMIN ENDPOINTS =====================

// Admin: Overview
app.get('/api/admin/overview', authMiddleware, adminMiddleware, (_req, res) => {
  const participants = db
    .prepare(
      `SELECT u.id, u.registration_code, u.full_name, u.email, u.phone, u.institution,
              u.academic_title, u.role, u.track, u.checked_in, u.checked_in_at, u.created_at,
              p.status as payment_status, p.amount as payment_amount, p.invoice_number
       FROM users u
       LEFT JOIN payments p ON p.user_id = u.id
       WHERE u.role != 'admin'
       ORDER BY u.created_at DESC`
    )
    .all();

  const abstracts = db
    .prepare(
      `SELECT a.*, u.full_name as author_name, u.email as author_email,
              u.institution as author_institution, u.registration_code
       FROM abstracts a
       JOIN users u ON u.id = a.user_id
       ORDER BY a.created_at DESC`
    )
    .all();

  const payments = db
    .prepare(
      `SELECT p.*, u.full_name, u.email, u.registration_code, u.role
       FROM payments p
       JOIN users u ON u.id = p.user_id
       ORDER BY p.updated_at DESC`
    )
    .all();

  const tracks = db.prepare('SELECT * FROM tracks ORDER BY sort_order ASC, id ASC').all();
  const settings = getSettingsMap();

  const stats = {
    totalParticipants: participants.length,
    presenters: participants.filter((p) => p.role === 'presenter').length,
    attendees: participants.filter((p) => p.role === 'attendee').length,
    checkedIn: participants.filter((p) => p.checked_in === 1).length,
    totalAbstracts: abstracts.length,
    pendingAbstracts: abstracts.filter((a) => a.status === 'pending').length,
    acceptedAbstracts: abstracts.filter((a) => a.status === 'accepted').length,
    paidRevenue: payments
      .filter((p) => p.status === 'paid')
      .reduce((sum, p) => sum + Number(p.amount || 0), 0),
    pendingPayments: payments.filter((p) => p.status === 'pending_verification').length,
  };

  res.json({ stats, participants, abstracts, payments, tracks, settings });
});

// Admin: Tracks CRUD
app.post('/api/admin/tracks', authMiddleware, adminMiddleware, (req, res) => {
  try {
    const { name_ku, name_en, description_ku = '', description_en = '' } = req.body || {};
    if (!name_ku || !name_en) {
      return res.status(400).json({ error: 'Kurdish and English track names are required' });
    }
    const baseSlug = name_en
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_|_$/g, '') || `track_${Date.now()}`;
    let slug = baseSlug;
    let suffix = 1;
    while (db.prepare('SELECT id FROM tracks WHERE slug = ?').get(slug)) {
      slug = `${baseSlug}_${suffix++}`;
    }
    const maxOrder = db.prepare('SELECT MAX(sort_order) as m FROM tracks').get();
    const nextOrder = Number(maxOrder?.m || 0) + 1;

    const result = db
      .prepare(
        `INSERT INTO tracks (slug, name_ku, name_en, description_ku, description_en, sort_order)
         VALUES (?, ?, ?, ?, ?, ?)`
      )
      .run(slug, name_ku.trim(), name_en.trim(), description_ku.trim(), description_en.trim(), nextOrder);

    const created = db.prepare('SELECT * FROM tracks WHERE id = ?').get(Number(result.lastInsertRowid));
    res.status(201).json({ track: created });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to create track' });
  }
});

app.put('/api/admin/tracks/:id', authMiddleware, adminMiddleware, (req, res) => {
  try {
    const id = Number(req.params.id);
    const existing = db.prepare('SELECT * FROM tracks WHERE id = ?').get(id);
    if (!existing) return res.status(404).json({ error: 'Track not found' });

    const { name_ku, name_en, description_ku = '', description_en = '', sort_order } = req.body || {};
    if (!name_ku || !name_en) {
      return res.status(400).json({ error: 'Kurdish and English track names are required' });
    }
    db.prepare(
      `UPDATE tracks SET name_ku = ?, name_en = ?, description_ku = ?, description_en = ?, sort_order = ? WHERE id = ?`
    ).run(
      name_ku.trim(),
      name_en.trim(),
      description_ku.trim(),
      description_en.trim(),
      sort_order !== undefined ? Number(sort_order) : existing.sort_order,
      id
    );
    const updated = db.prepare('SELECT * FROM tracks WHERE id = ?').get(id);
    res.json({ track: updated });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update track' });
  }
});

app.delete('/api/admin/tracks/:id', authMiddleware, adminMiddleware, (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT id FROM tracks WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Track not found' });
  db.prepare('DELETE FROM tracks WHERE id = ?').run(id);
  res.json({ ok: true });
});

// Admin: Update Conference Settings
app.put('/api/admin/settings', authMiddleware, adminMiddleware, (req, res) => {
  const allowedKeys = [
    'conf_name_ku',
    'conf_name_en',
    'conf_date_ku',
    'conf_date_en',
    'fee_presenter',
    'fee_attendee',
  ];
  const upsert = db.prepare(
    `INSERT INTO settings (key, value) VALUES (?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`
  );
  for (const key of allowedKeys) {
    if (req.body && req.body[key] !== undefined) {
      upsert.run(key, String(req.body[key]).trim());
    }
  }
  res.json({ settings: getSettingsMap() });
});

// Admin: Edit & Delete Participant
app.put('/api/admin/participants/:id', authMiddleware, adminMiddleware, (req, res) => {
  try {
    const id = Number(req.params.id);
    const existing = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
    if (!existing || existing.role === 'admin') {
      return res.status(404).json({ error: 'Participant not found' });
    }
    const {
      full_name = existing.full_name,
      email = existing.email,
      phone = existing.phone,
      institution = existing.institution,
      academic_title = existing.academic_title,
      role = existing.role,
      track = existing.track,
      checked_in = existing.checked_in,
    } = req.body || {};

    const safeRole = role === 'attendee' ? 'attendee' : 'presenter';
    const checkedVal = checked_in ? 1 : 0;
    const checkedAt = checkedVal && !existing.checked_in ? new Date().toISOString() : checkedVal ? existing.checked_in_at : null;

    db.prepare(
      `UPDATE users
       SET full_name = ?, email = ?, phone = ?, institution = ?, academic_title = ?,
           role = ?, track = ?, checked_in = ?, checked_in_at = ?
       WHERE id = ?`
    ).run(
      String(full_name).trim(),
      String(email).trim().toLowerCase(),
      String(phone).trim(),
      String(institution).trim(),
      String(academic_title).trim(),
      safeRole,
      String(track),
      checkedVal,
      checkedAt,
      id
    );
    const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
    res.json({ participant: sanitizeUser(updated) });
  } catch (err) {
    console.error(err);
    res.status(400).json({ error: err.message || 'Failed to update participant' });
  }
});

app.delete('/api/admin/participants/:id', authMiddleware, adminMiddleware, (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT id, role FROM users WHERE id = ?').get(id);
  if (!existing || existing.role === 'admin') {
    return res.status(404).json({ error: 'Participant not found' });
  }
  db.prepare('DELETE FROM users WHERE id = ?').run(id);
  res.json({ ok: true });
});

// Admin: Review or Full Edit Abstract + Delete Abstract
app.patch('/api/admin/abstracts/:id', authMiddleware, adminMiddleware, (req, res) => {
  const abstractId = Number(req.params.id);
  const { status, reviewer_notes = '' } = req.body || {};
  const allowed = ['pending', 'accepted', 'revision', 'rejected'];
  if (!allowed.includes(status)) {
    return res.status(400).json({ error: 'Invalid status' });
  }
  const existing = db.prepare('SELECT id FROM abstracts WHERE id = ?').get(abstractId);
  if (!existing) return res.status(404).json({ error: 'Abstract not found' });

  db.prepare(
    `UPDATE abstracts SET status = ?, reviewer_notes = ?, updated_at = datetime('now') WHERE id = ?`
  ).run(status, reviewer_notes.trim(), abstractId);

  const updated = db.prepare('SELECT * FROM abstracts WHERE id = ?').get(abstractId);
  res.json({ abstract: updated });
});

app.put('/api/admin/abstracts/:id', authMiddleware, adminMiddleware, (req, res) => {
  const abstractId = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM abstracts WHERE id = ?').get(abstractId);
  if (!existing) return res.status(404).json({ error: 'Abstract not found' });

  const {
    title = existing.title,
    track = existing.track,
    keywords = existing.keywords,
    co_authors = existing.co_authors,
    content = existing.content,
    status = existing.status,
    reviewer_notes = existing.reviewer_notes,
  } = req.body || {};

  const allowed = ['pending', 'accepted', 'revision', 'rejected'];
  if (!allowed.includes(status)) {
    return res.status(400).json({ error: 'Invalid status' });
  }
  const words = String(content).trim().split(/\s+/).filter(Boolean).length;

  db.prepare(
    `UPDATE abstracts
     SET title = ?, track = ?, keywords = ?, co_authors = ?, content = ?, word_count = ?,
         status = ?, reviewer_notes = ?, updated_at = datetime('now')
     WHERE id = ?`
  ).run(
    String(title).trim(),
    String(track),
    String(keywords).trim(),
    String(co_authors).trim(),
    String(content).trim(),
    words,
    status,
    String(reviewer_notes).trim(),
    abstractId
  );

  const updated = db.prepare('SELECT * FROM abstracts WHERE id = ?').get(abstractId);
  res.json({ abstract: updated });
});

app.delete('/api/admin/abstracts/:id', authMiddleware, adminMiddleware, (req, res) => {
  const abstractId = Number(req.params.id);
  const existing = db.prepare('SELECT id FROM abstracts WHERE id = ?').get(abstractId);
  if (!existing) return res.status(404).json({ error: 'Abstract not found' });
  db.prepare('DELETE FROM abstracts WHERE id = ?').run(abstractId);
  res.json({ ok: true });
});

// Admin: Verify or Full Edit Payment
app.patch('/api/admin/payments/:id', authMiddleware, adminMiddleware, (req, res) => {
  const paymentId = Number(req.params.id);
  const { status } = req.body || {};
  const allowed = ['unpaid', 'pending_verification', 'paid', 'rejected'];
  if (!allowed.includes(status)) {
    return res.status(400).json({ error: 'Invalid payment status' });
  }
  const existing = db.prepare('SELECT id FROM payments WHERE id = ?').get(paymentId);
  if (!existing) return res.status(404).json({ error: 'Payment not found' });

  const paidAt = status === 'paid' ? new Date().toISOString() : null;
  db.prepare(
    `UPDATE payments SET status = ?, paid_at = COALESCE(?, paid_at), updated_at = datetime('now') WHERE id = ?`
  ).run(status, paidAt, paymentId);

  const updated = db.prepare('SELECT * FROM payments WHERE id = ?').get(paymentId);
  res.json({ payment: updated });
});

app.put('/api/admin/payments/:id', authMiddleware, adminMiddleware, (req, res) => {
  const paymentId = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM payments WHERE id = ?').get(paymentId);
  if (!existing) return res.status(404).json({ error: 'Payment not found' });

  const {
    amount = existing.amount,
    method = existing.method,
    reference_number = existing.reference_number,
    status = existing.status,
  } = req.body || {};

  const allowed = ['unpaid', 'pending_verification', 'paid', 'rejected'];
  if (!allowed.includes(status)) {
    return res.status(400).json({ error: 'Invalid payment status' });
  }
  const paidAt = status === 'paid' ? existing.paid_at || new Date().toISOString() : null;
  db.prepare(
    `UPDATE payments
     SET amount = ?, method = ?, reference_number = ?, status = ?, paid_at = ?, updated_at = datetime('now')
     WHERE id = ?`
  ).run(Number(amount), String(method).trim(), String(reference_number).trim(), status, paidAt, paymentId);

  const updated = db.prepare('SELECT * FROM payments WHERE id = ?').get(paymentId);
  res.json({ payment: updated });
});

// Admin: Check-in participant
app.post('/api/admin/checkin', authMiddleware, adminMiddleware, (req, res) => {
  const { registration_code, user_id } = req.body || {};
  let user = null;
  if (registration_code) {
    user = db
      .prepare('SELECT * FROM users WHERE UPPER(registration_code) = UPPER(?)')
      .get(String(registration_code).trim());
  } else if (user_id) {
    user = db.prepare('SELECT * FROM users WHERE id = ?').get(Number(user_id));
  }
  if (!user) {
    return res.status(404).json({ error: 'Participant not found for this code' });
  }
  db.prepare("UPDATE users SET checked_in = 1, checked_in_at = datetime('now') WHERE id = ?").run(user.id);
  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(user.id);
  res.json({ user: sanitizeUser(updated) });
});

function toCsv(headers, rows) {
  const escape = (val) => {
    const str = String(val ?? '');
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const lines = [headers.map(escape).join(',')];
  for (const row of rows) {
    lines.push(row.map(escape).join(','));
  }
  return '\uFEFF' + lines.join('\r\n');
}

app.get('/api/admin/export/participants', authMiddleware, adminMiddleware, (_req, res) => {
  const rows = db
    .prepare(
      `SELECT u.registration_code, u.full_name, u.email, u.phone, u.institution,
              u.academic_title, u.role, u.track, u.checked_in, p.status as payment_status, p.amount
       FROM users u
       LEFT JOIN payments p ON p.user_id = u.id
       WHERE u.role != 'admin'
       ORDER BY u.created_at DESC`
    )
    .all();

  const csv = toCsv(
    [
      'Registration Code',
      'Full Name',
      'Email',
      'Phone',
      'Institution',
      'Academic Title',
      'Role',
      'Track',
      'Checked In',
      'Payment Status',
      'Amount (USD)',
    ],
    rows.map((r) => [
      r.registration_code,
      r.full_name,
      r.email,
      r.phone,
      r.institution,
      r.academic_title,
      r.role,
      r.track,
      r.checked_in ? 'Yes' : 'No',
      r.payment_status || 'unpaid',
      r.amount || 0,
    ])
  );

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="conference-participants.csv"');
  res.send(csv);
});

app.get('/api/admin/export/abstracts', authMiddleware, adminMiddleware, (_req, res) => {
  const rows = db
    .prepare(
      `SELECT u.registration_code, u.full_name, u.email, u.institution,
              a.title, a.track, a.keywords, a.co_authors, a.word_count, a.status, a.reviewer_notes, a.created_at
       FROM abstracts a
       JOIN users u ON u.id = a.user_id
       ORDER BY a.created_at DESC`
    )
    .all();

  const csv = toCsv(
    [
      'Reg Code',
      'Author',
      'Email',
      'Institution',
      'Title',
      'Track',
      'Keywords',
      'Co-Authors',
      'Word Count',
      'Status',
      'Reviewer Notes',
      'Submitted At',
    ],
    rows.map((r) => [
      r.registration_code,
      r.full_name,
      r.email,
      r.institution,
      r.title,
      r.track,
      r.keywords,
      r.co_authors,
      r.word_count,
      r.status,
      r.reviewer_notes,
      r.created_at,
    ])
  );

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="conference-abstracts.csv"');
  res.send(csv);
});

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(400).json({ error: err.message || 'Bad request' });
});

const distDir = path.join(rootDir, 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('/{*splat}', (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`Conference API server running on http://localhost:${PORT}`);
});
