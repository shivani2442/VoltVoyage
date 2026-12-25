// Volatile local test fixture. Not used by npm start or Docker.
const { createApp } = require('../app');
const { testDatabase } = require('./support/database');
testDatabase().then(db => {
  const app = createApp({ db, sessionSecret: 'test-only-session-secret-32-characters', authLimit: 1000 });
  app.listen(5055, '127.0.0.1', () => console.log('SQLite test API on 5055'));
});
