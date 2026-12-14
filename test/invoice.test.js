'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  validateInvoice, calculateInvoice, renderHtml, renderText, escapeHtml,
} = require('../src/invoice');

const sample = {
  number: 'INV-2026-001',
  date: '2026-12-14',
  dueDate: '2026-12-28',
  currency: 'USD',
  from: { name: 'Design Studio', email: 'hello@example.com' },
  to: { name: 'Client Ltd' },
  items: [
    { description: 'Logo design', quantity: 1, unitPrice: 300 },
    { description: 'Revision hour', quantity: 2.5, unitPrice: 40 },
  ],
  discountPercent: 10,
  taxPercent: 5,
  shipping: 0,
  amountPaid: 100,
};

test('totals: subtotal, discount, tax, balance due', () => {
  const calc = calculateInvoice(sample);
  assert.equal(calc.subtotal, 400);          // 300 + 2.5*40
  assert.equal(calc.discount, 40);           // 10% of 400
  assert.equal(calc.tax, 18);                // 5% of 360
  assert.equal(calc.total, 378);
  assert.equal(calc.balanceDue, 278);        // 378 - 100 paid
});

test('rounding to cents', () => {
  const calc = calculateInvoice({
    ...sample,
    items: [{ description: 'x', quantity: 3, unitPrice: 0.335 }],
    discountPercent: 0, taxPercent: 0, amountPaid: 0,
  });
  assert.equal(calc.subtotal, 1.01); // 1.005 -> 1.01
  assert.equal(calc.total, 1.01);
});

test('validation reports every problem at once', () => {
  const errors = validateInvoice({ items: [{ description: '', quantity: 0, unitPrice: -1 }] });
  assert.ok(errors.some((e) => e.includes('number')));
  assert.ok(errors.some((e) => e.includes('from.name')));
  assert.ok(errors.some((e) => e.includes('quantity')));
  assert.ok(errors.some((e) => e.includes('unitPrice')));
  assert.throws(() => calculateInvoice({}), /number is required/);
});

test('html contains parties, rows, totals and escapes markup', () => {
  const html = renderHtml({
    ...sample,
    to: { name: '<script>alert(1)</script>' },
  });
  assert.ok(html.includes('Invoice INV-2026-001'));
  assert.ok(html.includes('Logo design'));
  assert.ok(html.includes('$378.00'));
  assert.ok(html.includes('Balance due'));
  assert.ok(!html.includes('<script>alert(1)</script>'));
  assert.ok(html.includes('&lt;script&gt;'));
});

test('text invoice is readable and complete', () => {
  const text = renderText(sample);
  assert.ok(text.includes('INVOICE INV-2026-001'));
  assert.ok(text.includes('Total: $378.00'));
  assert.ok(text.includes('Balance due: $278.00'));
});

test('no optional rows when discount/tax/paid are absent', () => {
  const minimal = {
    number: 'INV-1',
    from: { name: 'A' },
    to: { name: 'B' },
    items: [{ description: 'Work', quantity: 1, unitPrice: 50 }],
  };
  const html = renderHtml(minimal);
  assert.ok(!html.includes('Discount'));
  assert.ok(!html.includes('Balance due'));
  assert.ok(html.includes('$50.00'));
});

test('escapeHtml escapes all five characters', () => {
  assert.equal(escapeHtml(`<a href="x">'&'</a>`),
    '&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;');
});
