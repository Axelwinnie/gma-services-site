'use strict';
// FIX6 tests: GET /tiktok/callback forwards gmalocal.<port>.<token> states to 127.0.0.1.
// Spawns server.js on a free local port with dummy TikTok values. No outside network.
const test = require('node:test');
const assert = require('node:assert');
const { spawn } = require('node:child_process');
const net = require('node:net');
const path = require('node:path');

const RANDPART = 'abcdefghijklmnopqrstuvwxyz_-12';  // 30 chars, allowed alphabet
const CODE = 'CODEzz98765';
let child, base, output = '';

// Ask the OS for a free port so the test never collides with a running server.
function freePort() {
  return new Promise((resolve, reject) => {
    const s = net.createServer();
    s.once('error', reject);
    s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => resolve(p)); });
  });
}

// GET a callback query without following redirects.
function hit(query) {
  return fetch(`${base}/tiktok/callback?${new URLSearchParams(query)}`, { redirect: 'manual' });
}

test.before(async () => {
  const port = await freePort();
  base = `http://127.0.0.1:${port}`;
  child = spawn(process.execPath, [path.join(__dirname, 'server.js')], {
    env: { ...process.env, PORT: String(port), TIKTOK_CLIENT_KEY: 'key-dummy', TIKTOK_CLIENT_SECRET: 'sec-dummy' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  child.stdout.on('data', (d) => { output += d; });
  child.stderr.on('data', (d) => { output += d; });
  for (let i = 0; i < 100; i++) {
    try { if ((await fetch(`${base}/tiktok/healthz`)).ok) return; } catch (_) { /* not up yet */ }
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error('server did not start');
});

test.after(() => { if (child) child.kill(); });

test('forwards code and state to 127.0.0.1 with safe headers', async () => {
  const state = `gmalocal.5555.${RANDPART}`;
  const r = await hit({ code: CODE, state, scope: 'user.info.basic', extra: 'x' });
  assert.strictEqual(r.status, 302);
  const loc = new URL(r.headers.get('location'));
  assert.strictEqual(loc.origin, 'http://127.0.0.1:5555');
  assert.strictEqual(loc.pathname, '/callback/');
  assert.deepStrictEqual([...loc.searchParams.keys()].sort(), ['code', 'state']);
  assert.strictEqual(loc.searchParams.get('code'), CODE);
  assert.strictEqual(loc.searchParams.get('state'), state);
  assert.strictEqual(r.headers.get('cache-control'), 'no-store');
  assert.strictEqual(r.headers.get('referrer-policy'), 'no-referrer');
  assert.ok(!output.includes(CODE), 'code must never be logged');
});

test('forwards error and error_type', async () => {
  const state = `gmalocal.65535.${RANDPART}`;
  const r = await hit({ error: 'access_denied', error_type: 'user_cancel', state });
  assert.strictEqual(r.status, 302);
  const loc = new URL(r.headers.get('location'));
  assert.strictEqual(loc.host, '127.0.0.1:65535');
  assert.strictEqual(loc.searchParams.get('error'), 'access_denied');
  assert.strictEqual(loc.searchParams.get('error_type'), 'user_cancel');
  assert.strictEqual(loc.searchParams.get('code'), null);
});

test('bad gmalocal states behave as before (state mismatch)', async () => {
  for (const state of [`gmalocal.80.${RANDPART}`, `gmalocal.70000.${RANDPART}`, `gmalocal.1023.${RANDPART}`,
    'gmalocal.5555.short', `gmalocal.5555.${RANDPART}@evil`, `gmalocal.evil.com.${RANDPART}`, `xgmalocal.5555.${RANDPART}`]) {
    const r = await hit({ code: CODE, state });
    assert.strictEqual(r.status, 400, state);
    assert.ok(!(r.headers.get('location') || '').includes('127.0.0.1'), state);
    await r.text();
  }
});

test('ordinary error still goes to denied page', async () => {
  const r = await hit({ error: 'access_denied', state: 'plainstate' });
  assert.strictEqual(r.status, 302);
  assert.strictEqual(r.headers.get('location'), '/tiktok?e=denied');
});

test('ordinary state without cookie is a mismatch', async () => {
  const r = await hit({ code: CODE, state: 'plainstate' });
  assert.strictEqual(r.status, 400);
  assert.match(await r.text(), /state mismatch/);
  assert.ok(!output.includes(CODE));
});
