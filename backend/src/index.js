// Local development server. On Vercel, api/index.js serves the same app.
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env'), quiet: true });

const app = require('./app');
const { ensureReady } = require('./db');

const PORT = process.env.PORT || 4000;

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Backend API listening on http://localhost:${PORT} (and on your network IP for mobile access)`);
  ensureReady()
    .then(() => console.log('Database ready.'))
    .catch((err) => console.error('Database connection failed:', err.message || err.code || String(err)));
});
