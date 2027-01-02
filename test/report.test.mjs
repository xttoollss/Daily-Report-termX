import test from 'node:test';
import assert from 'node:assert/strict';
import { blank, brief, carry, checks, report, reset } from '../report.js';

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

const NIL = '• Naphtha transfer : Nil';
const withForm = (term, forms) => report(term, '2027-01-01', { ...blank(), ...forms }).split('\n');
const real = { from: ['TK-A'], to: ['2TK-E'], status: 'Done' };

test('Naphtha transfer NIL is in the T1 and T3 report', () => {
  for (const term of ['T1', 'T3']) assert.ok(withForm(term, { xfer: [{ status: 'NIL' }] }).includes(NIL), term);
  assert.equal(brief('xfer', { status: 'NIL' }), 'Nil');
  assert.deepEqual(checks('T3', { ...blank(), xfer: [{ status: 'NIL' }] }), []);
});

test('Nil shows once, and not next to a real transfer', () => {
  assert.equal(withForm('T3', { xfer: [{ status: 'NIL' }, { status: 'NIL' }] }).filter(l => l === NIL).length, 1);
  const lines = withForm('T3', { xfer: [real, { status: 'NIL' }] });
  assert.ok(lines.includes('• Naphtha transfer from TK-A to 2TK-E Done'));
  assert.ok(!lines.includes(NIL));
});

test('NIL on other forms stays out of the report, and Nil does not carry over', () => {
  assert.ok(!withForm('T1', { feed: [{ status: 'NIL' }], c9: [{ status: 'NIL' }] }).some(l => /nil/i.test(l)));
  assert.deepEqual(carry('T3', { ...blank(), xfer: [{ status: 'NIL' }] }).xfer, [{}]);
});

test('reset empties one section only, and every field of it', () => {
  const full = () => ({ ...blank(), nc1: { pump: 'G' }, nc2: { pump: 'E' }, c2: { to: 'X', flow: '5' }, e102: '1', e102nb: '2', vret: '3',
    eq: { pk: ['A'], p01: ['B'], k101: ['A'], k201: ['A'], max: ['Yes'], p401: ['B'] }, tk: { syn: '2', synMt: '58' }, feed: [{ from: ['TK-5100A'] }, {}],
    extra: { NC: ['a'], Movement: ['b'] } });
  const after = (id, step) => { const d = full(); assert.equal(reset(d, id, step), true); return d; };
  assert.deepEqual(after('nc1'), { ...full(), nc1: {} });
  assert.deepEqual(after('feed'), { ...full(), feed: [{}] });
  assert.deepEqual(after('tk'), { ...full(), tk: {} });
  assert.deepEqual(after('c2'), { ...full(), c2: { to: 'NC2' } });
  assert.deepEqual(after('extra', 'Movement'), { ...full(), extra: { NC: ['a'] } });
  const { e102, e102nb, ...noVapor } = full();
  assert.deepEqual(after('vap'), noVapor);
  const { vret, ...rest } = full();
  assert.deepEqual(after('e1'), { ...rest, eq: { k201: ['A'], max: ['Yes'], p401: ['B'] } });
  assert.deepEqual(after('e2').eq, { pk: ['A'], p01: ['B'], k101: ['A'] });
  assert.equal(reset(blank(), 'feed'), false);
  assert.equal(reset(blank(), 'extra', 'NC'), false);
});
