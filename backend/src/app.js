// Lyncrest API (Express + Postgres). Exported for both the local server
// (src/index.js) and the Vercel serverless function (api/index.js).
const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { one, many, query, transaction, ensureReady } = require('./db');

const app = express();
app.set('trust proxy', 1);

// ----- Config -----
const DEV_JWT_SECRET = 'super-secret-key-change-me';
const JWT_SECRET = process.env.JWT_SECRET || DEV_JWT_SECRET;
const IS_PROD = process.env.NODE_ENV === 'production' || process.env.VERCEL_ENV === 'production';
const MISSING_SECRET = !process.env.JWT_SECRET || process.env.JWT_SECRET === DEV_JWT_SECRET;
if (MISSING_SECRET && IS_PROD) {
  // Fail closed: never sign tokens with the public default in production
  console.error('FATAL: JWT_SECRET must be set to a strong random value in production.');
  app.use('/api', (req, res) =>
    res.status(500).json({ message: 'Server is not configured: set JWT_SECRET in the hosting environment variables.' })
  );
} else if (MISSING_SECRET) {
  console.warn('WARNING: Using the default development JWT secret. Set JWT_SECRET before deploying.');
}

// ----- CORS -----
// In production on Vercel the site and API share one origin, so CORS is
// only needed for local development and optional extra origins.
const extraOrigins = (process.env.FRONTEND_URL || '')
  .split(',')
  .map((s) => s.trim().replace(/\/$/, ''))
  .filter(Boolean);
app.use(
  cors({
    origin(origin, callback) {
      if (!origin) return callback(null, true);
      if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) return callback(null, true);
      if (/^https?:\/\/(192\.168\.|10\.|172\.(1[6-9]|2[0-9]|3[01])\.)/.test(origin)) return callback(null, true);
      if (extraOrigins.includes(origin)) return callback(null, true);
      return callback(null, false);
    },
    credentials: true,
  })
);

// Profile pictures arrive as base64 data URLs, so that one route gets a larger body limit
const jsonDefault = express.json();
const jsonAvatar = express.json({ limit: '1mb' });
app.use((req, res, next) => (req.path === '/api/me/avatar' ? jsonAvatar : jsonDefault)(req, res, next));

// Health check does not touch the database
app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

// Make sure tables exist before handling anything else
app.use(async (req, res, next) => {
  try {
    await ensureReady();
    next();
  } catch (err) {
    console.error('Database not ready:', err.message || err.code || String(err));
    res.status(503).json({ message: 'Database unavailable. Check DATABASE_URL.' });
  }
});

// ----- Helpers -----
const now = () => new Date().toISOString();

function toId(value) {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 && n < 2 ** 31 ? n : null;
}

function toAmount(value) {
  const n = typeof value === 'string' ? Number(value.trim()) : Number(value);
  return Number.isFinite(n) && n > 0 && n < 1e12 ? Math.round(n * 100) / 100 : null;
}

const isDate = (v) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}/.test(v);

function generateToken(user) {
  return jwt.sign(
    { id: user.id, role: user.role, username: user.username, full_name: user.full_name, designation: user.designation },
    JWT_SECRET,
    { expiresIn: '8h' }
  );
}

async function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader) return res.status(401).json({ message: 'Missing Authorization header' });
  const [scheme, token] = authHeader.split(' ');
  if (scheme !== 'Bearer' || !token) return res.status(401).json({ message: 'Invalid Authorization header' });

  let payload;
  try {
    payload = jwt.verify(token, JWT_SECRET);
  } catch {
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
  // Re-load the user so deleted accounts lose access immediately and
  // role/designation changes apply without waiting for a new token.
  const user = await one(
    `SELECT id, username, role, full_name, designation FROM users WHERE id = $1 AND is_deleted = 0`,
    [toId(payload.id)]
  );
  if (!user) return res.status(401).json({ message: 'Account no longer exists' });
  req.user = user;
  next();
}

function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') return res.status(403).json({ message: 'Admin access required' });
  next();
}

function requireEmployee(action) {
  return (req, res, next) => {
    if (req.user.role !== 'employee') return res.status(403).json({ message: `Only employees can ${action}` });
    next();
  };
}

const cityForDesignation = (designation) =>
  (designation || '').trim() === 'Surallah' ? 'Surallah' : 'Koronadal City';

// ----- Auth -----
app.post('/api/auth/login', async (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) return res.status(400).json({ message: 'Username and password are required' });

  const user = await one(`SELECT * FROM users WHERE username = $1 AND is_deleted = 0`, [String(username)]);
  if (!user || !(await bcrypt.compare(String(password), user.password_hash))) {
    return res.status(401).json({ message: 'Invalid credentials' });
  }
  res.json({
    token: generateToken(user),
    user: {
      id: user.id,
      username: user.username,
      role: user.role,
      full_name: user.full_name,
      designation: user.designation,
      avatar: user.avatar || null,
    },
  });
});

// ----- Admin: accounts -----
app.post('/api/admin/users', authMiddleware, requireAdmin, async (req, res) => {
  const { username, password, role, full_name, designation } = req.body || {};
  if (!username || !password || !full_name || !designation) {
    return res.status(400).json({ message: 'Username, password, full name and designation are required' });
  }
  const userRole = role === 'admin' ? 'admin' : 'employee';
  const hash = await bcrypt.hash(String(password), 10);
  try {
    const row = await one(
      `INSERT INTO users (username, password_hash, full_name, designation, role, created_at)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
      [String(username).trim(), hash, full_name, designation, userRole, now()]
    );
    res.status(201).json({ id: row.id, username, full_name, designation, role: userRole });
  } catch (err) {
    if (err.code === '23505') return res.status(400).json({ message: 'Username already exists' });
    throw err;
  }
});

app.get('/api/admin/users', authMiddleware, requireAdmin, async (req, res) => {
  res.json(
    await many(
      `SELECT id, username, full_name, designation, role, avatar, created_at
       FROM users WHERE is_deleted = 0 ORDER BY created_at DESC`
    )
  );
});

app.patch('/api/admin/users/:id', authMiddleware, requireAdmin, async (req, res) => {
  const id = toId(req.params.id);
  const { full_name, designation } = req.body || {};
  if (!full_name || !designation) return res.status(400).json({ message: 'Full name and designation are required' });
  if (!id) return res.status(404).json({ message: 'User not found' });

  const user = await one(
    `UPDATE users SET full_name = $1, designation = $2 WHERE id = $3
     RETURNING id, username, full_name, designation, role, avatar, created_at`,
    [full_name, designation, id]
  );
  if (!user) return res.status(404).json({ message: 'User not found' });
  res.json(user);
});

app.patch('/api/admin/users/:id/reset-password', authMiddleware, requireAdmin, async (req, res) => {
  const id = toId(req.params.id);
  if (!id) return res.status(404).json({ message: 'User not found' });
  const hash = await bcrypt.hash('123', 10);
  const result = await query(`UPDATE users SET password_hash = $1 WHERE id = $2`, [hash, id]);
  if (result.rowCount === 0) return res.status(404).json({ message: 'User not found' });
  res.json({ message: 'Password reset to default (123).' });
});

app.get('/api/admin/performance', authMiddleware, requireAdmin, async (req, res) => {
  res.json(
    await many(`
      SELECT u.id, u.username, u.full_name, u.designation,
             COALESCE(l.total_lots_sold, 0)  AS total_lots_sold,
             COALESCE(e.total_expense, 0)    AS total_expense,
             COALESCE(l.clients_handled, 0)  AS clients_handled
      FROM users u
      LEFT JOIN (
        SELECT sold_by AS employee_id,
               COUNT(*)::int AS total_lots_sold,
               COUNT(DISTINCT lower(trim(buyer_name)))::int AS clients_handled
        FROM lot_sales GROUP BY sold_by
      ) l ON l.employee_id = u.id
      LEFT JOIN (
        SELECT employee_id, SUM(amount) AS total_expense
        FROM proposals WHERE status = 'APPROVED' GROUP BY employee_id
      ) e ON e.employee_id = u.id
      WHERE u.role = 'employee' AND u.is_deleted = 0
      ORDER BY total_lots_sold DESC, total_expense DESC, clients_handled DESC
    `)
  );
});

// Two-admin deletion
app.post('/api/admin/users/:id/delete-request', authMiddleware, requireAdmin, async (req, res) => {
  const targetUserId = toId(req.params.id);
  if (!targetUserId) return res.status(400).json({ message: 'Invalid user id' });

  const user = await one(`SELECT id, is_deleted FROM users WHERE id = $1`, [targetUserId]);
  if (!user || user.is_deleted) return res.status(404).json({ message: 'User not found' });

  const existing = await one(`SELECT id FROM deletion_requests WHERE user_id = $1 AND status = 'PENDING'`, [targetUserId]);
  if (existing) return res.status(400).json({ message: 'Deletion already pending for this account' });

  const createdAt = now();
  const row = await one(
    `INSERT INTO deletion_requests (user_id, requested_by, status, created_at)
     VALUES ($1, $2, 'PENDING', $3) RETURNING id`,
    [targetUserId, req.user.id, createdAt]
  );
  res.status(201).json({ id: row.id, user_id: targetUserId, requested_by: req.user.id, status: 'PENDING', created_at: createdAt });
});

app.get('/api/admin/deletion-queue', authMiddleware, requireAdmin, async (req, res) => {
  res.json(
    await many(`
      SELECT dr.id, dr.user_id,
             u.username AS user_username, u.full_name AS user_full_name,
             u.designation AS user_designation, u.role AS user_role,
             dr.requested_by, rb.username AS requested_by_username,
             dr.status, dr.created_at
      FROM deletion_requests dr
      JOIN users u ON dr.user_id = u.id
      JOIN users rb ON dr.requested_by = rb.id
      WHERE dr.status = 'PENDING'
      ORDER BY dr.created_at ASC
    `)
  );
});

app.patch('/api/admin/deletion-queue/:id/approve', authMiddleware, requireAdmin, async (req, res) => {
  const requestId = toId(req.params.id);
  if (!requestId) return res.status(400).json({ message: 'Invalid request id' });

  const outcome = await transaction(async (client) => {
    const dr = (await client.query(`SELECT * FROM deletion_requests WHERE id = $1 FOR UPDATE`, [requestId])).rows[0];
    if (!dr || dr.status !== 'PENDING') return { status: 404, message: 'Deletion request not found or not pending' };
    if (dr.requested_by === req.user.id) return { status: 400, message: 'A different admin must approve this deletion' };

    const user = (await client.query(`SELECT id, role, is_deleted FROM users WHERE id = $1`, [dr.user_id])).rows[0];
    if (!user || user.is_deleted) return { status: 404, message: 'User not found' };

    if (user.role === 'admin') {
      const others = (
        await client.query(
          `SELECT COUNT(*)::int AS count FROM users WHERE role = 'admin' AND is_deleted = 0 AND id <> $1`,
          [user.id]
        )
      ).rows[0];
      if (others.count === 0) return { status: 400, message: 'Cannot delete the last remaining admin account' };
    }

    await client.query(`UPDATE users SET is_deleted = 1 WHERE id = $1`, [dr.user_id]);
    await client.query(
      `UPDATE deletion_requests SET status = 'APPROVED', approved_by = $1, decided_at = $2 WHERE id = $3`,
      [req.user.id, now(), requestId]
    );
    return { status: 200, message: 'Account deleted (soft delete).' };
  });
  res.status(outcome.status).json({ message: outcome.message });
});

app.patch('/api/admin/deletion-queue/:id/reject', authMiddleware, requireAdmin, async (req, res) => {
  const requestId = toId(req.params.id);
  if (!requestId) return res.status(400).json({ message: 'Invalid request id' });
  const result = await query(
    `UPDATE deletion_requests SET status = 'REJECTED', approved_by = $1, decided_at = $2
     WHERE id = $3 AND status = 'PENDING'`,
    [req.user.id, now(), requestId]
  );
  if (result.rowCount === 0) return res.status(404).json({ message: 'Deletion request not found or not pending' });
  res.json({ message: 'Deletion request rejected.' });
});

// ----- Proposals -----
const PROPOSAL_CATEGORIES = ['Transportation', 'Meals', 'Office Supplies', 'Miscellaneous'];

app.post('/api/proposals', authMiddleware, requireEmployee('create proposals'), async (req, res) => {
  const { description, category, use_date } = req.body || {};
  const amount = toAmount(req.body?.amount);
  if (!amount || !isDate(use_date)) return res.status(400).json({ message: 'A positive amount and a valid date are required' });
  const cat = (category || '').trim();
  if (cat && !PROPOSAL_CATEGORIES.includes(cat)) {
    return res.status(400).json({ message: `Category must be one of: ${PROPOSAL_CATEGORIES.join(', ')}` });
  }
  const title = description ? String(description).slice(0, 200) : 'Budget request';
  const month = use_date.slice(0, 7);
  const ts = now();
  const row = await one(
    `INSERT INTO proposals (employee_id, title, description, amount, category, use_date, month, status, created_at, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, 'PENDING', $8, $8) RETURNING id`,
    [req.user.id, title, description || '', amount, cat, use_date, month, ts]
  );
  res.status(201).json({
    id: row.id, employee_id: req.user.id, title, description: description || '', amount,
    category: cat, use_date, month, status: 'PENDING', created_at: ts, updated_at: ts,
  });
});

app.get('/api/proposals', authMiddleware, async (req, res) => {
  const { status, month } = req.query;
  const where = [];
  const params = [];
  if (req.user.role === 'employee') {
    params.push(req.user.id);
    where.push(`p.employee_id = $${params.length}`);
  }
  if (status) {
    params.push(String(status).toUpperCase());
    where.push(`p.status = $${params.length}`);
  }
  if (month) {
    params.push(String(month));
    where.push(`p.month = $${params.length}`);
  }
  res.json(
    await many(
      `SELECT p.*, u.username AS employee_username, u.full_name AS employee_full_name,
              u.designation AS employee_designation
       FROM proposals p JOIN users u ON p.employee_id = u.id
       ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
       ORDER BY p.created_at DESC`,
      params
    )
  );
});

// Only PENDING proposals can be decided; approving records one BUDGET transaction.
app.patch('/api/proposals/:id/status', authMiddleware, requireAdmin, async (req, res) => {
  const finalStatus = String(req.body?.status || '').toUpperCase();
  if (!['APPROVED', 'REJECTED'].includes(finalStatus)) {
    return res.status(400).json({ message: 'Status must be APPROVED or REJECTED' });
  }
  const id = toId(req.params.id);
  if (!id) return res.status(404).json({ message: 'Proposal not found' });

  const outcome = await transaction(async (client) => {
    const ts = now();
    const updated = (
      await client.query(
        `UPDATE proposals SET status = $1, updated_at = $2, decided_at = $2, decided_by = $3
         WHERE id = $4 AND status = 'PENDING' RETURNING *`,
        [finalStatus, ts, req.user.id, id]
      )
    ).rows[0];
    if (!updated) {
      const existing = (await client.query(`SELECT status FROM proposals WHERE id = $1`, [id])).rows[0];
      return existing
        ? { status: 409, body: { message: `Proposal has already been ${existing.status.toLowerCase()}` } }
        : { status: 404, body: { message: 'Proposal not found' } };
    }
    if (finalStatus === 'APPROVED') {
      await client.query(
        `INSERT INTO transactions (proposal_id, created_by, type, amount, description, date, created_at)
         VALUES ($1, $2, 'BUDGET', $3, $4, $5, $6)`,
        [updated.id, req.user.id, updated.amount, `Budget approved: ${updated.title}`, updated.use_date || `${updated.month}-01`, ts]
      );
    }
    return { status: 200, body: { message: 'Proposal updated', status: finalStatus } };
  });
  res.status(outcome.status).json(outcome.body);
});

// ----- Transactions -----
app.post('/api/transactions', authMiddleware, requireAdmin, async (req, res) => {
  const { proposal_id, type, description, date } = req.body || {};
  const amount = toAmount(req.body?.amount);
  if (!type || !amount || !isDate(date)) return res.status(400).json({ message: 'Type, a positive amount and date are required' });
  const txType = String(type).toUpperCase();
  if (!['BUDGET', 'EXPENSE', 'INCOME'].includes(txType)) return res.status(400).json({ message: 'Invalid transaction type' });
  const ts = now();
  const pid = proposal_id ? toId(proposal_id) : null;
  const row = await one(
    `INSERT INTO transactions (proposal_id, created_by, type, amount, description, date, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
    [pid, req.user.id, txType, amount, description || '', date, ts]
  );
  res.status(201).json({ id: row.id, proposal_id: pid, created_by: req.user.id, type: txType, amount, description: description || '', date, created_at: ts });
});

function monthKeyFrom(query) {
  const { month, year } = query;
  if (month && year) return `${year}-${String(month).padStart(2, '0')}`;
  if (month) return String(month);
  return null;
}

app.get('/api/transactions', authMiddleware, requireAdmin, async (req, res) => {
  const key = monthKeyFrom(req.query);
  res.json(
    await many(
      `SELECT t.*, p.title AS proposal_title,
              emp.full_name AS proposed_by_name, approver.full_name AS approved_by_name
       FROM transactions t
       LEFT JOIN proposals p ON t.proposal_id = p.id
       LEFT JOIN users emp ON p.employee_id = emp.id
       LEFT JOIN users approver ON t.created_by = approver.id
       ${key ? 'WHERE substr(t.date, 1, 7) = $1' : ''}
       ORDER BY t.date DESC, t.id DESC`,
      key ? [key] : []
    )
  );
});

app.get('/api/admin/summary', authMiddleware, requireAdmin, async (req, res) => {
  const key = monthKeyFrom(req.query);
  const params = key ? [key] : [];
  const [proposals, transactions] = await Promise.all([
    many(
      `SELECT status, COUNT(*)::int AS count, SUM(amount) AS total_amount
       FROM proposals ${key ? 'WHERE month = $1' : ''} GROUP BY status`,
      params
    ),
    many(
      `SELECT type, COUNT(*)::int AS count, SUM(amount) AS total_amount
       FROM transactions ${key ? 'WHERE substr(date, 1, 7) = $1' : ''} GROUP BY type`,
      params
    ),
  ]);
  res.json({ month: key, proposals, transactions });
});

// ----- Own account -----
app.patch('/api/me/password', authMiddleware, async (req, res) => {
  const { current_password, new_password } = req.body || {};
  if (!current_password || !new_password) {
    return res.status(400).json({ message: 'Current password and new password are required' });
  }
  const user = await one(`SELECT password_hash FROM users WHERE id = $1`, [req.user.id]);
  if (!user) return res.status(404).json({ message: 'User not found' });
  if (!(await bcrypt.compare(String(current_password), user.password_hash))) {
    return res.status(401).json({ message: 'Current password is incorrect' });
  }
  const hash = await bcrypt.hash(String(new_password), 10);
  await query(`UPDATE users SET password_hash = $1 WHERE id = $2`, [hash, req.user.id]);
  res.json({ message: 'Password updated successfully' });
});

const AVATAR_PATTERN = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/;
const AVATAR_MAX_CHARS = 700 * 1024; // ~500 KB image; the app uploads ~256px pictures (~30 KB)

app.get('/api/me', authMiddleware, async (req, res) => {
  const user = await one(`SELECT id, username, role, full_name, designation, avatar FROM users WHERE id = $1`, [req.user.id]);
  res.json({ ...user, avatar: user.avatar || null });
});

app.put('/api/me/avatar', authMiddleware, async (req, res) => {
  const { avatar } = req.body || {};
  if (typeof avatar !== 'string' || !AVATAR_PATTERN.test(avatar)) {
    return res.status(400).json({ message: 'Picture must be a PNG, JPEG or WebP image' });
  }
  if (avatar.length > AVATAR_MAX_CHARS) return res.status(413).json({ message: 'Picture is too large' });
  await query(`UPDATE users SET avatar = $1 WHERE id = $2`, [avatar, req.user.id]);
  res.json({ avatar });
});

app.delete('/api/me/avatar', authMiddleware, async (req, res) => {
  await query(`UPDATE users SET avatar = NULL WHERE id = $1`, [req.user.id]);
  res.json({ avatar: null });
});

// ----- Lots -----
const CITIES = ['Koronadal City', 'Surallah'];

app.post('/api/lots', authMiddleware, requireAdmin, async (req, res) => {
  const { address, city_municipality } = req.body || {};
  if (!address || !city_municipality) return res.status(400).json({ message: 'Address and city/municipality are required' });
  if (!CITIES.includes(city_municipality)) {
    return res.status(400).json({ message: 'City/municipality must be Koronadal City or Surallah' });
  }
  const ts = now();
  const row = await one(
    `INSERT INTO lots (address, city_municipality, created_at) VALUES ($1, $2, $3) RETURNING id`,
    [String(address).trim(), city_municipality, ts]
  );
  res.status(201).json({ id: row.id, address: String(address).trim(), city_municipality, created_at: ts });
});

app.get('/api/lots', authMiddleware, async (req, res) => {
  const isAdmin = req.user.role === 'admin';
  res.json(
    await many(
      `SELECT l.*, ls.id AS sale_id, ls.receipt_no, ls.amount AS sale_amount, ls.buyer_name, ls.remarks,
              ls.buying_process, ls.applicant_status, ls.created_at AS sold_at,
              u.full_name AS sold_by_name
       FROM lots l
       LEFT JOIN lot_sales ls ON ls.lot_id = l.id
       LEFT JOIN users u ON ls.sold_by = u.id
       ${isAdmin ? '' : 'WHERE l.city_municipality = $1'}
       ORDER BY l.city_municipality, l.address`,
      isAdmin ? [] : [cityForDesignation(req.user.designation)]
    )
  );
});

const BUYING_PROCESSES = ['Full cash', 'Reservation fee', 'Reservation fee & down payment'];
const APPLICANT_STATUSES = ['New applicant', 'Member'];

app.post('/api/lots/:id/sale', authMiddleware, requireEmployee('record lot sales'), async (req, res) => {
  const lotId = toId(req.params.id);
  if (!lotId) return res.status(400).json({ message: 'Invalid lot id' });
  const { receipt_no, buyer_name, remarks, buying_process, applicant_status } = req.body || {};
  const amount = toAmount(req.body?.amount);
  if (!receipt_no || !amount || !buyer_name || !buying_process || !applicant_status) {
    return res.status(400).json({ message: 'Receipt #, a positive amount, buyer name, buying process and status are required' });
  }
  if (!APPLICANT_STATUSES.includes(applicant_status)) {
    return res.status(400).json({ message: 'Applicant status must be "New applicant" or "Member"' });
  }
  if (!BUYING_PROCESSES.includes(buying_process)) {
    return res.status(400).json({ message: 'Buying process must be Full cash, Reservation fee, or Reservation fee & down payment' });
  }

  const lot = await one(`SELECT id, city_municipality FROM lots WHERE id = $1`, [lotId]);
  if (!lot) return res.status(404).json({ message: 'Lot not found' });
  if (lot.city_municipality !== cityForDesignation(req.user.designation)) {
    return res.status(403).json({ message: 'You can only record sales for lots in your designation area' });
  }

  const ts = now();
  try {
    const row = await one(
      `INSERT INTO lot_sales (lot_id, sold_by, receipt_no, amount, buyer_name, remarks, buying_process, applicant_status, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING id`,
      [lotId, req.user.id, String(receipt_no).trim(), amount, String(buyer_name).trim(), remarks || null, buying_process, applicant_status, ts]
    );
    res.status(201).json({
      id: row.id, lot_id: lotId, receipt_no: String(receipt_no).trim(), amount, buyer_name: String(buyer_name).trim(),
      remarks: remarks || null, buying_process, applicant_status, created_at: ts,
    });
  } catch (err) {
    // UNIQUE(lot_id): a lot can only be sold once, even with simultaneous requests
    if (err.code === '23505') return res.status(400).json({ message: 'This lot is already marked as sold' });
    throw err;
  }
});

app.delete('/api/lots/:id', authMiddleware, requireAdmin, async (req, res) => {
  const lotId = toId(req.params.id);
  if (!lotId) return res.status(400).json({ message: 'Invalid lot id' });
  // lot_sales rows are removed by ON DELETE CASCADE
  const result = await query(`DELETE FROM lots WHERE id = $1`, [lotId]);
  if (result.rowCount === 0) return res.status(404).json({ message: 'Lot not found' });
  res.json({ message: 'Lot deleted' });
});

// ----- Remittances -----
app.post('/api/remittances', authMiddleware, requireEmployee('create remittances'), async (req, res) => {
  const { collection, date, receipt_no } = req.body || {};
  const amount = toAmount(req.body?.amount);
  if (!collection || !amount || !isDate(date) || !receipt_no) {
    return res.status(400).json({ message: 'Collection, a positive amount, date and receipt number are required' });
  }
  const row = await one(
    `INSERT INTO remittances (employee_id, collection, amount, date, receipt_no, created_at)
     VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
    [req.user.id, collection, amount, date, receipt_no, now()]
  );
  res.json({ id: row.id, message: 'Remittance created successfully' });
});

app.get('/api/remittances', authMiddleware, requireEmployee('view remittances'), async (req, res) => {
  res.json(await many(`SELECT * FROM remittances WHERE employee_id = $1 ORDER BY created_at DESC`, [req.user.id]));
});

// ----- Errors -----
app.use('/api', (req, res) => res.status(404).json({ message: 'Not found' }));

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err && err.type === 'entity.too.large') return res.status(413).json({ message: 'Request is too large' });
  if (err && err.type === 'entity.parse.failed') return res.status(400).json({ message: 'Invalid JSON body' });
  console.error(err);
  res.status(500).json({ message: 'Server error' });
});

module.exports = app;
