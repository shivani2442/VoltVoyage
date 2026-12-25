require('dotenv').config();
const { createApp } = require('./app');
const { createDatabase, initializeDatabase } = require('./db');
async function start() {
  if (!process.env.SESSION_SECRET || process.env.SESSION_SECRET.length < 32)
    throw new Error('Set SESSION_SECRET to at least 32 characters in backend2/.env');
  const db = createDatabase();
  await initializeDatabase(db);
  const app = createApp({ db, sessionSecret: process.env.SESSION_SECRET });
  const server = app.listen(process.env.PORT || 5000, '0.0.0.0', () =>
    console.log('VoltVoyage API listening on port ' + server.address().port));
  for (const signal of ['SIGTERM', 'SIGINT'])
    process.once(signal, () => server.close(async () => { await db.end(); process.exit(0); }));
}
start().catch(error => { console.error('Startup failed: ' + error.message); process.exitCode = 1; });
