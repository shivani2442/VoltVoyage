const mysql = require('mysql2/promise');
const { readFileSync } = require('node:fs');
function createDatabase() {
  return mysql.createPool({
    host: process.env.DB_HOST || '127.0.0.1', port: Number(process.env.DB_PORT || 3306),
    socketPath: process.env.DB_SOCKET_PATH || undefined,
    ssl: process.env.DB_SSL_CA ? { ca: readFileSync(process.env.DB_SSL_CA), rejectUnauthorized: true } : undefined,
    serverPublicKey: process.env.DB_SERVER_PUBLIC_KEY_PATH ? readFileSync(process.env.DB_SERVER_PUBLIC_KEY_PATH) : undefined,
    user: process.env.DB_USER || 'voltvoyage', password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME || 'voltvoyage', waitForConnections: true, connectionLimit: 10,
  });
}
async function initializeDatabase(db) {
  await db.query(`CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(32) NOT NULL,
    email VARCHAR(100) NOT NULL UNIQUE, password VARCHAR(255) NOT NULL,
    isAdmin BOOLEAN NOT NULL DEFAULT FALSE)`);
  await db.query(`CREATE TABLE IF NOT EXISTS evs (
    id INT AUTO_INCREMENT PRIMARY KEY, userId INT NOT NULL,
    evName VARCHAR(100) NOT NULL, evModel VARCHAR(100) NOT NULL,
    evYear INT NOT NULL, evBatteryCapacity INT NOT NULL, evRange INT NOT NULL,
    evPowerReserve INT NOT NULL, evChargingConnector VARCHAR(100) NOT NULL,
    FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE)`);
  await db.query(`CREATE TABLE IF NOT EXISTS stations (
    id INT AUTO_INCREMENT PRIMARY KEY, stationId VARCHAR(100) NOT NULL UNIQUE,
    noOfVisits INT NOT NULL DEFAULT 0, parkingFee DECIMAL(10,2) NOT NULL DEFAULT 0,
    perkWh DECIMAL(10,2) NOT NULL DEFAULT 0)`);
}
module.exports = { createDatabase, initializeDatabase };
