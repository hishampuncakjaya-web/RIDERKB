/* Ujian tulen ayatbot.js: node --test functions/tests/ayatbot.test.js */
'use strict';
const test = require('node:test'), assert = require('node:assert'), A = require('../ayatbot');
test('setiap topik: hook + kisah, pendek, tiada harga/dakwaan, panggilan BOSS', () => {
  for (const [k, [h, c]] of Object.entries(A.J)) for (const x of h.concat(c)) {
    assert(x.length <= 160, k + ' ' + x.length); assert(!/\bRM\s?\d|\d+\s?%|komisen|markup|percuma|dijamin|undefined/i.test(x), k + ': ' + x);
    if (!/^(ron|roff|kyc)/.test(k)) assert(!/\banda\b/i.test(x), k + ': ' + x);
  }
});
test('susun: urutan hook, kisah, fakta, CTA; ayat tidak berulang berturut-turut', () => {
  let last = ''; for (let i = 0; i < 30; i++) { const L = A.susun('caj', 'FAKTA', 'CTA').split('\n\n'); assert.equal(L.length, 4); assert.deepEqual(L.slice(2), ['FAKTA', 'CTA']); assert.notEqual(L[0], last); last = L[0]; }
});
test('terlalu panjang: kisah digugurkan, fakta dan CTA kekal', () => { const f = 'x'.repeat(900), t = A.susun('caj', f, 'CTA'); assert.equal(t.split('\n\n').length, 3); assert(t.includes(f) && t.endsWith('CTA')); });
