// Local route tests use real SQL in an in-memory SQLite database.
// Set TEST_MYSQL=1 to run the same tests against a disposable MySQL database.
async function testDatabase() {
  if (process.env.TEST_MYSQL === '1') {
    const { createDatabase, initializeDatabase } = require('../../db');
    const db = createDatabase();
    await initializeDatabase(db);
    return db;
  }
  const { DatabaseSync } = require('node:sqlite');
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec(`
    PRAGMA foreign_keys = ON;
    CREATE TABLE users (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE, password TEXT NOT NULL, isAdmin INTEGER NOT NULL DEFAULT 0);
    CREATE TABLE evs (id INTEGER PRIMARY KEY AUTOINCREMENT, userId INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      evName TEXT NOT NULL, evModel TEXT NOT NULL, evYear INTEGER NOT NULL, evBatteryCapacity INTEGER NOT NULL,
      evRange INTEGER NOT NULL, evPowerReserve INTEGER NOT NULL, evChargingConnector TEXT NOT NULL);
    CREATE TABLE stations (id INTEGER PRIMARY KEY AUTOINCREMENT, stationId TEXT NOT NULL UNIQUE,
      noOfVisits INTEGER NOT NULL DEFAULT 0, parkingFee REAL NOT NULL DEFAULT 0, perkWh REAL NOT NULL DEFAULT 0);
  `);
  async function execute(sql, params = []) {
    try {
      const statement = sqlite.prepare(sql);
      if (/^SELECT/i.test(sql)) return [statement.all(...params).map(row => ({ ...row }))];
      const result = statement.run(...params);
      return [{ insertId: Number(result.lastInsertRowid), affectedRows: Number(result.changes) }];
    } catch (error) {
      if (error.message.includes('UNIQUE constraint failed')) error.code = 'ER_DUP_ENTRY';
      throw error;
    }
  }
  return { execute, query: execute, end: async () => sqlite.close() };
}
module.exports = { testDatabase };
