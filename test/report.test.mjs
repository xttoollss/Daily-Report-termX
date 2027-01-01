import test from 'node:test';
import assert from 'node:assert/strict';
import { blank, carry, checks, report } from '../report.js';

const t3 = tk => report('T3', '2027-01-01', { ...blank(), tk });

test('tanker lines show the total MT after the count', () => {
  const text = t3({ syn: '2', synMt: '58.048', tg: '1', tgMt: ' 20.5 ', tl: '3', tlMt: '61' });
  assert.match(text, /^• BD tanker Synthomer : 2 \(58\.048MT\)$/m);
  assert.match(text, /^• BD Top Glove : 1 \(20\.5MT\)$/m);
  assert.match(text, /^• TL Tanker : 3 \(61MT\)$/m);
});

test('tanker lines without MT stay as before', () => {
  const text = t3({ syn: '2', tg: 'nil', tgMt: '5' });
  assert.match(text, /^• BD tanker Synthomer : 2$/m);
  assert.match(text, /^• BD Top Glove : nil$/m);
  assert.doesNotMatch(text, /TL Tanker/);
});

test('warns when MT is filled but there is no tanker count', () => {
  const d = tk => checks('T3', { ...blank(), tk });
  assert.deepEqual(d({ synMt: '58' }), ['BD Synthomer: MT is filled but there is no tanker count, so it is not in the report']);
  assert.equal(d({ tl: 'nil', tlMt: '5' }).length, 1);
  assert.deepEqual(d({ syn: '2', synMt: '58' }), []);
});

test('MT does not carry over to the next report', () => {
  assert.deepEqual(carry('T3', { ...blank(), tk: { syn: '2', synMt: '58' } }).tk, {});
});
