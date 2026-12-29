import test from 'node:test';
import assert from 'node:assert/strict';
import worker, { parseVersion, compareVersions } from '../cloudflare/src/worker.js';

function fakeDb(rows = [], options = {}) {
  const state = { inserts: [], deleted: false, updated: false };
  return {
    state,
    prepare(sql) {
      let params = [];
      return {
        bind(...values) { params = values; return this; },
        async first() {
          if (sql.includes('SELECT 1')) return { ok: 1 };
          if (sql.includes('SELECT version')) return rows[0] ?? null;
          return null;
        },
        async all() {
          return { results: rows.slice(0, params[1] || 100) };
        },
        async run() {
          if (options.duplicate) throw new Error('UNIQUE constraint failed: releases.channel, releases.version');
          state.inserts.push({ sql, params });
          return { success: true };
        }
      };
    }
  };
}

const envFor = (db = fakeDb()) => ({ DB: db, ADMIN_TOKEN: 'unit-test-only-token' });
const request = (path, init = {}) => new Request('https://unit.test' + path, init);

test('parses stable semantic versions and rejects malformed versions', () => {
  assert.deepEqual(parseVersion('1.2.3'), { major: 1, minor: 2, patch: 3, prerelease: null });
  assert.deepEqual(parseVersion('1.2.3-rc.1'), { major: 1, minor: 2, patch: 3, prerelease: 'rc.1' });
  assert.equal(parseVersion('1.02.3'), null);
  assert.equal(parseVersion('1.2'), null);
  assert.equal(parseVersion('v1.2.3'), null);
});

test('compares semantic versions numerically, not lexicographically', () => {
  assert.equal(compareVersions('0.10.0', '0.9.9'), 1);
  assert.equal(compareVersions('1.0.0', '1.0.0'), 0);
  assert.equal(compareVersions('1.0.0', '1.0.1'), -1);
  assert.equal(compareVersions('1.0.0', '1.0.0-beta.1'), 1);
});

test('health endpoint checks the database', async () => {
  const response = await worker.fetch(request('/api/v1/health'), envFor());
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { ok: true, service: 'calculator-tng-updates' });
});

test('latest endpoint returns the latest release payload', async () => {
  const rows = [{ version: '0.5.2', channel: 'stable', published_at: '2026-12-29T00:00:00.000Z', min_supported_version: null, notes_json: '{"en":"Fixes"}' }];
  const response = await worker.fetch(request('/api/v1/latest'), envFor(fakeDb(rows)));
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.release.version, '0.5.2');
  assert.equal(body.release.notes.en, 'Fixes');
});

test('history endpoint caps the requested row count', async () => {
  let requestedLimit = null;
  const db = { prepare(sql) { let args=[]; return { bind(...x){args=x;requestedLimit=args[2];return this;}, async all(){return {results:[]};} }; } };
  const response = await worker.fetch(request('/api/v1/releases?limit=9999'), envFor(db));
  assert.equal(response.status, 200);
  assert.equal(requestedLimit, 100);
});

test('publish route rejects missing or wrong admin credentials', async () => {
  const res1 = await worker.fetch(request('/api/v1/admin/releases', { method:'POST', headers:{'content-type':'application/json'}, body:JSON.stringify({version:'0.5.3'}) }), envFor());
  const res2 = await worker.fetch(request('/api/v1/admin/releases', { method:'POST', headers:{'content-type':'application/json','authorization':'Bearer wrong'}, body:JSON.stringify({version:'0.5.3'}) }), envFor());
  assert.equal(res1.status, 401);
  assert.equal(res2.status, 401);
});

test('publish route inserts a valid new release once', async () => {
  const db = fakeDb();
  const response = await worker.fetch(request('/api/v1/admin/releases', {
    method:'POST', headers:{'content-type':'application/json','authorization':'Bearer unit-test-only-token'},
    body:JSON.stringify({version:'0.5.3',notes:{en:'New release',fa:'نسخه جدید'}})
  }), envFor(db));
  assert.equal(response.status, 201);
  assert.equal(db.state.inserts.length, 1);
  assert.equal(db.state.inserts[0].params[1], '0.5.3');
});

test('publish route rejects invalid semantic version strings', async () => {
  const response = await worker.fetch(request('/api/v1/admin/releases', {
    method:'POST', headers:{'content-type':'application/json','authorization':'Bearer unit-test-only-token'}, body:JSON.stringify({version:'0.05.3'})
  }), envFor());
  assert.equal(response.status, 400);
});

test('publish route rejects duplicates without overwriting the old release', async () => {
  const db = fakeDb([], { duplicate:true });
  const response = await worker.fetch(request('/api/v1/admin/releases', {
    method:'POST', headers:{'content-type':'application/json','authorization':'Bearer unit-test-only-token'}, body:JSON.stringify({version:'0.5.2'})
  }), envFor(db));
  assert.equal(response.status, 409);
  assert.equal(db.state.inserts.length, 0);
});

test('CORS is granted only to the packaged Tauri origins', async () => {
  const allowed = await worker.fetch(request('/api/v1/health', { headers:{origin:'https://tauri.localhost'} }), envFor());
  const denied = await worker.fetch(request('/api/v1/health', { headers:{origin:'https://evil.example'} }), envFor());
  assert.equal(allowed.headers.get('access-control-allow-origin'), 'https://tauri.localhost');
  assert.equal(denied.headers.get('access-control-allow-origin'), null);
});