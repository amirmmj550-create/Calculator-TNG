import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const html = await readFile(new URL('../frontend/index.html', import.meta.url), 'utf8');
const app = await readFile(new URL('../frontend/assets/app.js', import.meta.url), 'utf8');
const math = await readFile(new URL('../frontend/assets/math-engine.js', import.meta.url), 'utf8');

test('frontend entry includes key workspaces', () => {
  for (const section of ['geometry', 'mathematics', 'physics', 'matrix', 'symbolic', 'timer', 'history']) {
    assert.match(html, new RegExp(section, 'i'));
  }
});

test('native bridge stays optional for browser preview', () => {
  assert.match(html, /native-bridge\.js/);
  assert.match(app, /__TAURI_INTERNALS__/);
});

test('math engine exposes common scientific functions', () => {
  for (const fn of ['sin', 'cos', 'tan', 'sqrt', 'log']) {
    assert.match(math, new RegExp(fn, 'i'));
  }
});
