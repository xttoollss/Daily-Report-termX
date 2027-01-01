import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

test('keeps caches of other apps', async () => {
  const on = {}, deleted = [];
  vm.runInNewContext(readFileSync(new URL('../sw.js', import.meta.url), 'utf8'), {
    self: { addEventListener: (type, fn) => { on[type] = fn; }, clients: { claim() {} } },
    caches: { keys: async () => ['tdr-v6', 't3-v3', 'tdr-v7'], delete: async k => deleted.push(k) },
  });
  let done;
  on.activate({ waitUntil: p => { done = p; } });
  await done;
  assert.deepEqual(deleted, ['tdr-v6']);
});
