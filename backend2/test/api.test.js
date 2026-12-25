const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const bcrypt = require('bcryptjs');
const { createApp } = require('../app');
const { testDatabase } = require('./support/database');
let db, app, alice, bob, aliceUser, bobUser;
const runId = Date.now() + '-' + process.pid;
const email = name => name + '-' + runId + '@example.invalid';
const password = 'Test-only-password-42';
const ev = { evName: 'Demo EV', evModel: 'Model One', evYear: 2024,
  evBatteryCapacity: 80, evRange: 400, evPowerReserve: 300, evChargingConnector: 'CCS' };
before(async () => {
  db = await testDatabase();
  app = createApp({ db, sessionSecret: 'test-only-session-secret-32-characters', authLimit: 1000,
    placesFetch: async () => ({ ok: true, json: async () => ({ places: [] }) }) });
  alice = request.agent(app); bob = request.agent(app);
  aliceUser = (await alice.post('/auth/register').send({ name: 'Alice', email: email('alice'), password }).expect(201)).body;
  bobUser = (await bob.post('/auth/register').send({ name: 'Bob', email: email('bob'), password, isAdmin: true }).expect(201)).body;
});
after(async () => {
  if (db) {
    await db.execute('DELETE FROM users WHERE email = ?', [email('alice')]);
    await db.execute('DELETE FROM users WHERE email = ?', [email('bob')]);
    await db.end();
  }
});
test('health checks the database', async () => { await request(app).get('/health').expect(200, { status: 'ok' }); });
test('unauthenticated callers cannot access profiles, vehicles, stations, places, or email', async () => {
  for (const path of ['/auth/me', '/user/' + aliceUser.id, '/evs/' + aliceUser.id, '/stations', '/places/nearby'])
    await request(app).get(path).expect(401);
  await request(app).post('/evs').send(ev).expect(401);
  await request(app).post('/send-email').expect(401);
});
test('signup returns only public fields and stores a password hash', async () => {
  assert.deepEqual(Object.keys(aliceUser).sort(), ['email','id','name']);
  const [rows] = await db.execute('SELECT * FROM users WHERE id = ?', [aliceUser.id]);
  assert.notEqual(rows[0].password, password);
  assert.equal(await bcrypt.compare(password, rows[0].password), true);
});
test('signup cannot grant admin access', async () => {
  const [rows] = await db.execute('SELECT * FROM users WHERE id = ?', [bobUser.id]);
  assert.equal(Number(rows[0].isAdmin), 0);
  await bob.post('/stations').send({ stationId: 'untrusted' }).expect(403);
  await bob.patch('/stations/1').send({ stationId: 'untrusted', noOfVisits: 1 }).expect(403);
});
test('duplicate email registration returns conflict', async () => {
  await request(app).post('/auth/register').send({ name: 'Alice', email: email('alice').toUpperCase(), password }).expect(409);
});
test('invalid signup and empty login return validation errors', async () => {
  await request(app).post('/auth/register').send({ name: 'A', email: 'invalid', password: 'short' }).expect(400);
  await request(app).post('/auth/register').send({ name: 'A', email: email('unused'), password: 'x'.repeat(73) }).expect(400);
  await request(app).post('/auth/login').send({}).expect(400);
});
test('unknown user and wrong password return 401 without crashing', async () => {
  await request(app).post('/auth/login').send({ email: email('missing'), password }).expect(401);
  await request(app).post('/auth/login').send({ email: email('alice'), password: 'incorrect' }).expect(401);
  await request(app).get('/health').expect(200);
});
test('profile response excludes password hashes and admin flags', async () => {
  const result = await alice.get('/user/' + aliceUser.id).expect(200);
  assert.deepEqual(result.body, aliceUser);
});
test('cross-user profile and EV access is denied', async () => {
  await bob.get('/user/' + aliceUser.id).expect(403);
  await bob.get('/evs/' + aliceUser.id).expect(403);
  await bob.post('/evs').send({ ...ev, userId: aliceUser.id }).expect(403);
});
test('vehicle creation persists validated data for its owner', async () => {
  const result = await alice.post('/evs').send(ev).expect(201);
  assert.equal(result.body.userId, aliceUser.id);
  const list = await alice.get('/evs/' + aliceUser.id).expect(200);
  assert.equal(list.body.length, 1);
  assert.equal(list.body[0].evName, ev.evName);
  assert.deepEqual((await bob.get('/evs/' + bobUser.id).expect(200)).body, []);
});
test('invalid EV values are rejected', async () => {
  for (const patch of [{ evBatteryCapacity: 101 }, { evRange: -1 }, { evPowerReserve: 401 }, { evName: '' }, { evYear: null }])
    await alice.post('/evs').send({ ...ev, ...patch }).expect(400);
});
test('missing station returns 404', async () => { await alice.get('/stations/2147483647').expect(404); });
test('cross-origin mutations are rejected', async () => {
  await alice.post('/evs').set('Origin', 'https://untrusted.example').send(ev).expect(403);
});
test('station provider config and coordinate errors are explicit', async () => {
  const old = process.env.GOOGLE_PLACES_API_KEY;
  delete process.env.GOOGLE_PLACES_API_KEY;
  try {
    await alice.get('/places/nearby?lat=999&lng=0').expect(400);
    await alice.get('/places/nearby?lat=37.79&lng=-122.39').expect(503);
    process.env.GOOGLE_PLACES_API_KEY = 'test-placeholder';
    await alice.get('/places/nearby?lat=37.79&lng=-122.39').expect(200, { places: [] });
  } finally {
    if (old === undefined) delete process.env.GOOGLE_PLACES_API_KEY;
    else process.env.GOOGLE_PLACES_API_KEY = old;
  }
});
test('booking endpoint reports unimplemented functionality', async () => { await alice.post('/send-email').expect(501); });
test('logout invalidates the session and login restores it', async () => {
  await alice.post('/auth/logout').expect(204);
  await alice.get('/auth/me').expect(401);
  await alice.post('/auth/login').send({ email: email('alice'), password }).expect(200, aliceUser);
  await alice.get('/auth/me').expect(200, aliceUser);
});
test('malformed JSON is rejected', async () => {
  await request(app).post('/auth/login').set('Content-Type','application/json').send('{').expect(400);
});
test('database failures return a generic error without exposing details', async () => {
  const failing = createApp({ db: { query: async () => { throw new Error('private database detail'); } }, sessionSecret: 'test-only-session-secret-32-characters' });
  await request(failing).get('/health').expect(500, { message: 'Request failed' });
});
