import test from 'node:test';
import assert from 'node:assert/strict';
import { publishRelease } from '../scripts/publish-release.mjs';

const base = {
  token: 'test-secret-token',
  version: '0.5.3',
  notesEn: 'Improved calculations.',
  notesFa: 'بهبود محاسبات.',
};

test('publishes metadata using an Authorization header and no token in the body', async () => {
  let captured;
  const result = await publishRelease({
    ...base,
    fetchImpl: async (url, options) => {
      captured = { url, options, body: JSON.parse(options.body) };
      return new Response(JSON.stringify({ ok: true, release: { version: '0.5.3', channel: 'stable' } }), { status: 201 });
    },
  });
  assert.equal(result.release.version, '0.5.3');
  assert.equal(captured.options.method, 'POST');
  assert.equal(captured.options.headers.authorization, 'Bearer test-secret-token');
  assert.equal(JSON.stringify(captured.body).includes('test-secret-token'), false);
  assert.equal(captured.body.notes.fa, 'بهبود محاسبات.');
});

test('requires a release token', async () => {
  await assert.rejects(() => publishRelease({ ...base, token: '' }), /CLOUDFLARE_RELEASE_TOKEN/);
});

test('rejects stable prerelease versions before making a request', async () => {
  await assert.rejects(() => publishRelease({ ...base, version: '0.5.3-rc.1' }), /Stable releases cannot use a prerelease/);
});

test('rejects duplicate versions without attempting an overwrite', async () => {
  await assert.rejects(() => publishRelease({
    ...base,
    fetchImpl: async () => new Response(JSON.stringify({ error: 'release_already_exists' }), { status: 409 }),
  }), /already exists.*append-only/);
});

test('does not follow redirects when publishing a release', async () => {
  let redirectMode;
  await publishRelease({
    ...base,
    fetchImpl: async (_url, options) => {
      redirectMode = options.redirect;
      return new Response(JSON.stringify({ ok: true, release: { version: '0.5.3', channel: 'stable' } }), { status: 201 });
    },
  });
  assert.equal(redirectMode, 'error');
});