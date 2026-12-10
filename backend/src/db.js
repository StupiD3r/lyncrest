// Postgres access (Supabase in production).
// Set DATABASE_URL to your Supabase connection string.
const { Pool, types } = require('pg');
const bcrypt = require('bcryptjs');
const { SCHEMA_SQL } = require('./schema');

// Return BIGINT (e.g. COUNT/SUM over ints) as JS numbers instead of strings
types.setTypeParser(20, (v) => (v === null ? null : Number(v)));
// NUMERIC -> number (amounts are DOUBLE PRECISION already, this covers casts)
types.setTypeParser(1700, (v) => (v === null ? null : Number(v)));

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  console.error(
    'FATAL: DATABASE_URL is not set. Put your Supabase connection string in backend/.env (see backend/.env.example).'
  );
}

const isLocal = /@(localhost|127\.0\.0\.1)(:|\/)/.test(connectionString || '');

const pool = new Pool({
  connectionString,
  // Supabase requires TLS; local Postgres usually has none
  ssl: isLocal ? false : { rejectUnauthorized: false },
  // Serverless functions run many small instances: keep each pool tiny
  max: Number(process.env.PG_POOL_MAX || (process.env.VERCEL ? 3 : 10)),
  idleTimeoutMillis: 10_000,
  connectionTimeoutMillis: 10_000,
});

pool.on('error', (err) => console.error('Postgres pool error:', err.message));

async function query(text, params) {
  return pool.query(text, params);
}

async function one(text, params) {
  const { rows } = await pool.query(text, params);
  return rows[0] || null;
}

async function many(text, params) {
  const { rows } = await pool.query(text, params);
  return rows;
}

async function transaction(fn) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

// Create tables (idempotent) and seed the first admin. Runs once per
// server start / serverless cold start.
let readyPromise = null;
function ensureReady() {
  if (!readyPromise) {
    readyPromise = (async () => {
      await pool.query(SCHEMA_SQL);
      const admin = await one(`SELECT COUNT(*)::int AS count FROM users WHERE role = 'admin' AND is_deleted = 0`);
      if (admin.count === 0) {
        const hash = bcrypt.hashSync('admin123', 10);
        const res = await query(
          `INSERT INTO users (username, password_hash, full_name, designation, role, created_at)
           VALUES ('admin', $1, 'Default Admin', 'Koronadal', 'admin', $2)
           ON CONFLICT (username) DO NOTHING`,
          [hash, new Date().toISOString()]
        );
        if (res.rowCount > 0) {
          console.log('Seeded default admin user: username=admin, password=admin123 (change it after first login)');
        }
      }
    })().catch((err) => {
      readyPromise = null; // retry on next request
      throw err;
    });
  }
  return readyPromise;
}

module.exports = { pool, query, one, many, transaction, ensureReady };
