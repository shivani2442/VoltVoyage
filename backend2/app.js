const express = require('express');
const cors = require('cors');
const session = require('express-session');
const bcrypt = require('bcryptjs');
const { rateLimit } = require('express-rate-limit');
const helmet = require('helmet');

const asyncRoute = handler => (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
const publicUser = user => ({ id: user.id, name: user.name, email: user.email });
const text = (value, max) => typeof value === 'string' && value.trim().length > 0 && value.trim().length <= max;
const integer = (value, min, max) => Number.isInteger(value) && value >= min && value <= max;

function createApp({ db, sessionSecret, sessionStore, authLimit = 60, placesFetch = fetch }) {
  const app = express();
  const origin = process.env.CLIENT_ORIGIN || 'http://localhost:5173';
  app.disable('x-powered-by');
  app.use(helmet());
  app.use(cors({ origin, credentials: true }));
  app.use(express.json({ limit: '16kb' }));
  app.use((req, res, next) => {
    if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method) && req.get('origin') && req.get('origin') !== origin)
      return res.status(403).json({ message: 'Origin not allowed' });
    next();
  });
  app.use(session({
    name: 'voltvoyage.sid', secret: sessionSecret, resave: false, saveUninitialized: false,
    ...(sessionStore ? { store: sessionStore } : {}),
    cookie: { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', maxAge: 86400000 },
  }));
  app.get('/health', asyncRoute(async (_req, res) => {
    await db.query('SELECT 1'); res.json({ status: 'ok' });
  }));
  app.use('/auth', rateLimit({ windowMs: 15 * 60 * 1000, limit: authLimit, standardHeaders: 'draft-7', legacyHeaders: false }));
  async function signIn(req, user) {
    await new Promise((resolve, reject) => req.session.regenerate(error => error ? reject(error) : resolve()));
    req.session.user = { ...publicUser(user), isAdmin: Boolean(user.isAdmin) };
    await new Promise((resolve, reject) => req.session.save(error => error ? reject(error) : resolve()));
  }
  const requireAuth = (req, res, next) => req.session.user ? next() : res.status(401).json({ message: 'Sign in required' });
  const requireOwner = (req, res, next) => Number(req.params.id || req.params.userId) === req.session.user.id
    ? next() : res.status(403).json({ message: 'Access denied' });
  const requireAdmin = (req, res, next) => req.session.user.isAdmin ? next() : res.status(403).json({ message: 'Admin access required' });

  app.post('/auth/register', asyncRoute(async (req, res) => {
    const { name, email, password } = req.body || {};
    if (!text(name, 32) || !text(email, 100) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
        typeof password !== 'string' || password.length < 8 || Buffer.byteLength(password) > 72)
      return res.status(400).json({ message: 'Provide name, valid email, and password of 8+ characters (maximum 72 bytes)' });
    const normalizedEmail = email.trim().toLowerCase();
    const hash = await bcrypt.hash(password, 12);
    let result;
    try {
      [result] = await db.execute('INSERT INTO users (name,email,password,isAdmin) VALUES (?,?,?,FALSE)', [name.trim(), normalizedEmail, hash]);
    } catch (error) {
      if (error.code === 'ER_DUP_ENTRY') return res.status(409).json({ message: 'Email already registered' });
      throw error;
    }
    const user = { id: result.insertId, name: name.trim(), email: normalizedEmail, isAdmin: false };
    await signIn(req, user); res.status(201).json(publicUser(user));
  }));
  app.post('/auth/login', asyncRoute(async (req, res) => {
    const { email, password } = req.body || {};
    if (!text(email, 100) || typeof password !== 'string' || !password || Buffer.byteLength(password) > 72)
      return res.status(400).json({ message: 'Provide email and password' });
    const [rows] = await db.execute('SELECT * FROM users WHERE email = ?', [email.trim().toLowerCase()]);
    const user = rows[0];
    if (!user || !(await bcrypt.compare(password, user.password)))
      return res.status(401).json({ message: 'Invalid credentials' });
    await signIn(req, user); res.json(publicUser(user));
  }));
  app.get('/auth/me', requireAuth, (req, res) => res.json(publicUser(req.session.user)));
  app.post('/auth/logout', requireAuth, (req, res, next) => {
    req.session.destroy(error => {
      if (error) return next(error);
      res.clearCookie('voltvoyage.sid', { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production' });
      res.sendStatus(204);
    });
  });
  app.get('/user/:id', requireAuth, requireOwner, asyncRoute(async (req, res) => {
    const [rows] = await db.execute('SELECT id,name,email FROM users WHERE id = ?', [req.session.user.id]);
    if (!rows.length) return res.status(404).json({ message: 'User not found' });
    res.json(rows[0]);
  }));
  app.get('/evs/:userId', requireAuth, requireOwner, asyncRoute(async (req, res) => {
    const [rows] = await db.execute('SELECT * FROM evs WHERE userId = ?', [req.session.user.id]); res.json(rows);
  }));
  app.post('/evs', requireAuth, asyncRoute(async (req, res) => {
    const b = req.body || {};
    if (b.userId !== undefined && Number(b.userId) !== req.session.user.id)
      return res.status(403).json({ message: 'Access denied' });
    if (!text(b.evName, 100) || !text(b.evModel, 100) || !text(b.evChargingConnector, 100) ||
        !integer(b.evYear, 1990, new Date().getFullYear() + 2) || !integer(b.evBatteryCapacity, 0, 100) ||
        !integer(b.evRange, 1, 2000) || !integer(b.evPowerReserve, 0, b.evRange))
      return res.status(400).json({ message: 'Provide valid EV details: battery 0-100%, range 1-2000 km, reserve within range' });
    const ev = { userId: req.session.user.id, evName: b.evName.trim(), evModel: b.evModel.trim(), evYear: b.evYear,
      evBatteryCapacity: b.evBatteryCapacity, evRange: b.evRange, evPowerReserve: b.evPowerReserve,
      evChargingConnector: b.evChargingConnector.trim() };
    const [result] = await db.execute('INSERT INTO evs (userId,evName,evModel,evYear,evBatteryCapacity,evRange,evPowerReserve,evChargingConnector) VALUES (?,?,?,?,?,?,?,?)', Object.values(ev));
    res.status(201).json({ id: result.insertId, ...ev });
  }));
  app.get('/stations', requireAuth, asyncRoute(async (_req, res) => {
    const [rows] = await db.query('SELECT * FROM stations'); res.json(rows);
  }));
  app.get('/stations/:id', requireAuth, asyncRoute(async (req, res) => {
    const [rows] = await db.execute('SELECT * FROM stations WHERE id = ?', [req.params.id]);
    if (!rows.length) return res.status(404).json({ message: 'Station not found' });
    res.json(rows[0]);
  }));
  app.post('/stations', requireAuth, requireAdmin, asyncRoute(async (req, res) => {
    const { stationId, noOfVisits = 0, parkingFee = 0, perkWh = 0 } = req.body || {};
    if (!text(stationId, 100) || !integer(noOfVisits, 0, 1000000) ||
        ![parkingFee, perkWh].every(value => typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 100000))
      return res.status(400).json({ message: 'Invalid station details' });
    const [result] = await db.execute('INSERT INTO stations (stationId,noOfVisits,parkingFee,perkWh) VALUES (?,?,?,?)', [stationId.trim(), noOfVisits, parkingFee, perkWh]);
    res.status(201).json({ id: result.insertId, stationId: stationId.trim(), noOfVisits, parkingFee, perkWh });
  }));
  app.patch('/stations/:id', requireAuth, requireAdmin, asyncRoute(async (req, res) => {
    const { stationId, noOfVisits } = req.body || {};
    if (!text(stationId, 100) || !integer(noOfVisits, 0, 1000000))
      return res.status(400).json({ message: 'Invalid station details' });
    const [result] = await db.execute('UPDATE stations SET stationId = ?, noOfVisits = ? WHERE id = ?', [stationId.trim(), noOfVisits, req.params.id]);
    if (!result.affectedRows) return res.status(404).json({ message: 'Station not found' });
    res.json({ id: Number(req.params.id), stationId: stationId.trim(), noOfVisits });
  }));
  app.get('/places/nearby', requireAuth, rateLimit({ windowMs: 60000, limit: 20, standardHeaders: 'draft-7', legacyHeaders: false }), asyncRoute(async (req, res) => {
    const lat = Number(req.query.lat), lng = Number(req.query.lng);
    if (req.query.lat === undefined || req.query.lng === undefined || !Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180)
      return res.status(400).json({ message: 'Provide valid lat and lng coordinates' });
    if (!process.env.GOOGLE_PLACES_API_KEY)
      return res.status(503).json({ message: 'Station search is not configured. Set GOOGLE_PLACES_API_KEY on the API server.' });
    let response;
    try {
      response = await placesFetch('https://places.googleapis.com/v1/places:searchNearby', {
        method: 'POST', signal: AbortSignal.timeout(10000),
        headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': process.env.GOOGLE_PLACES_API_KEY,
          'X-Goog-FieldMask': 'places.id,places.displayName,places.formattedAddress,places.location,places.evChargeOptions,places.currentOpeningHours' },
        body: JSON.stringify({ includedTypes: ['electric_vehicle_charging_station'], maxResultCount: 10,
          locationRestriction: { circle: { center: { latitude: lat, longitude: lng }, radius: 5000 } } }),
      });
      if (!response.ok) return res.status(502).json({ message: 'Station provider rejected the request. Check Places API access and billing.' });
      const result = await response.json();
      res.json({ places: Array.isArray(result.places) ? result.places : [] });
    } catch {
      res.status(502).json({ message: 'Station provider is unavailable. Try again later.' });
    }
  }));
  app.post('/send-email', requireAuth, (_req, res) => res.status(501).json({ message: 'Booking and email delivery are not implemented in this prototype' }));
  app.use((_req, res) => res.status(404).json({ message: 'Route not found' }));
  app.use((error, _req, res, _next) => {
    if (error.code === 'ER_DUP_ENTRY') return res.status(409).json({ message: 'Record already exists' });
    if (error.type === 'entity.parse.failed') return res.status(400).json({ message: 'Invalid JSON' });
    if (error.type === 'entity.too.large') return res.status(413).json({ message: 'Request too large' });
    console.error('Request failed:', error.code || error.name);
    res.status(500).json({ message: 'Request failed' });
  });
  return app;
}
module.exports = { createApp };
