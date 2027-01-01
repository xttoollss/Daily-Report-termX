import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import vm from 'node:vm';

test('keeps caches of other apps', async () => {
  const on = {}, deleted = [];
  vm.runInNewContext(readFileSync(new URL('../sw.js', import.meta.url), 'utf8'), {
    self: { addEventListener: (type, fn) => { on[type] = fn; }, clients: { claim() {} } },
    caches: { keys: async () => ['tdr-v7', 't3-v3', 'tdr-v8'], delete: async k => deleted.push(k) },
  });
  let done;
  on.activate({ waitUntil: p => { done = p; } });
  await done;
  assert.deepEqual(deleted, ['tdr-v7']);
});

test('stores the logo and only files that exist', async () => {
  const on = {}, stored = [];
  vm.runInNewContext(readFileSync(new URL('../sw.js', import.meta.url), 'utf8'), {
    self: { addEventListener: (type, fn) => { on[type] = fn; }, skipWaiting() {} },
    caches: { open: async () => ({ addAll: async list => stored.push(...list) }) },
  });
  let done;
  on.install({ waitUntil: p => { done = p; } });
  await done;
  assert.ok(stored.includes('logo.webp'));
  for (const name of stored) assert.ok(existsSync(new URL('../' + name, import.meta.url)), name);
});
