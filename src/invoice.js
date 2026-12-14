'use strict';

/**
 * Invoice Generator core: validate an invoice object, compute totals
 * (line items, discount, tax, shipping, amount paid, balance due) and
 * render a clean, print-ready standalone HTML invoice or plain text.
 * Zero dependencies; works offline.
 */

function isNonEmptyString(v) {
  return typeof v === 'string' && v.trim().length > 0;
}

function round2(n) {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

function validateInvoice(inv) {
  const errors = [];
  if (!inv || typeof inv !== 'object') return ['invoice must be a JSON object'];
  if (!isNonEmptyString(inv.number)) errors.push('number is required (e.g. "INV-2026-001")');
  if (!inv.from || !isNonEmptyString(inv.from.name)) errors.push('from.name is required');
  if (!inv.to || !isNonEmptyString(inv.to.name)) errors.push('to.name is required');
  if (!Array.isArray(inv.items) || inv.items.length === 0) {
    errors.push('items must be a non-empty array');
  } else {
    inv.items.forEach((item, i) => {
      if (!item || !isNonEmptyString(item.description)) {
        errors.push(`items[${i}].description is required`);
      }
      if (!(typeof item?.quantity === 'number' && item.quantity > 0)) {
        errors.push(`items[${i}].quantity must be a number greater than 0`);
      }
      if (!(typeof item?.unitPrice === 'number' && item.unitPrice >= 0)) {
        errors.push(`items[${i}].unitPrice must be a number of 0 or more`);
      }
    });
  }
  for (const key of ['discountPercent', 'taxPercent']) {
    if (inv[key] !== undefined && !(typeof inv[key] === 'number' && inv[key] >= 0 && inv[key] <= 100)) {
      errors.push(`${key} must be a number between 0 and 100`);
    }
  }
  for (const key of ['shipping', 'amountPaid']) {
    if (inv[key] !== undefined && !(typeof inv[key] === 'number' && inv[key] >= 0)) {
      errors.push(`${key} must be a number of 0 or more`);
    }
  }
  return errors;
}

function calculateInvoice(inv) {
  const errors = validateInvoice(inv);
  if (errors.length) throw new Error(errors.join('; '));

  const items = inv.items.map((item) => ({
    description: item.description,
    quantity: item.quantity,
    unitPrice: round2(item.unitPrice),
    lineTotal: round2(item.quantity * item.unitPrice),
  }));
  const subtotal = round2(items.reduce((sum, i) => sum + i.lineTotal, 0));
  const discountPercent = inv.discountPercent || 0;
  const discount = round2((subtotal * discountPercent) / 100);
  const taxable = round2(subtotal - discount);
  const taxPercent = inv.taxPercent || 0;
  const tax = round2((taxable * taxPercent) / 100);
  const shipping = round2(inv.shipping || 0);
  const total = round2(taxable + tax + shipping);
  const amountPaid = round2(inv.amountPaid || 0);
  const balanceDue = round2(total - amountPaid);

  return {
    items, subtotal, discountPercent, discount, taxable,
    taxPercent, tax, shipping, total, amountPaid, balanceDue,
  };
}

function money(amount, currency = 'USD', locale = 'en-US') {
  try {
    return new Intl.NumberFormat(locale, { style: 'currency', currency }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
}

function escapeHtml(text) {
  return String(text)
    .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;').replaceAll("'", '&#39;');
}

function partyLines(party) {
  return [party.name, party.email, party.address, party.phone]
    .filter(isNonEmptyString)
    .map((line) => escapeHtml(line))
    .join('<br>');
}

function renderHtml(inv) {
  const calc = calculateInvoice(inv);
  const currency = inv.currency || 'USD';
  const m = (n) => money(n, currency, inv.locale || 'en-US');
  const rows = calc.items.map((i) => `
        <tr>
          <td>${escapeHtml(i.description)}</td>
          <td class="num">${i.quantity}</td>
          <td class="num">${m(i.unitPrice)}</td>
          <td class="num">${m(i.lineTotal)}</td>
        </tr>`).join('');
  const totalRow = (label, value, cls = '') =>
    `<tr class="${cls}"><td colspan="3">${label}</td><td class="num">${value}</td></tr>`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Invoice ${escapeHtml(inv.number)}</title>
<style>
  body { font-family: -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
         color: #1a1a1a; margin: 40px auto; max-width: 760px; padding: 0 24px; }
  h1 { font-size: 28px; margin: 0 0 4px; }
  .meta { color: #555; margin-bottom: 28px; }
  .parties { display: flex; justify-content: space-between; gap: 32px; margin-bottom: 28px; }
  .parties h2 { font-size: 12px; text-transform: uppercase; letter-spacing: .08em; color: #777; }
  table { width: 100%; border-collapse: collapse; }
  th, td { padding: 10px 8px; border-bottom: 1px solid #e5e5e5; text-align: left; }
  th { font-size: 12px; text-transform: uppercase; letter-spacing: .06em; color: #777; }
  .num { text-align: right; font-variant-numeric: tabular-nums; }
  tfoot td { border-bottom: none; }
  tfoot .grand td { font-weight: 700; font-size: 17px; border-top: 2px solid #1a1a1a; }
  .notes { margin-top: 32px; color: #444; white-space: pre-wrap; }
  @media print { body { margin: 0; } }
</style>
</head>
<body>
  <h1>Invoice ${escapeHtml(inv.number)}</h1>
  <div class="meta">
    ${inv.date ? `Issued: ${escapeHtml(inv.date)}` : ''}
    ${inv.dueDate ? ` &middot; Due: ${escapeHtml(inv.dueDate)}` : ''}
  </div>
  <div class="parties">
    <div><h2>From</h2>${partyLines(inv.from)}</div>
    <div><h2>Billed to</h2>${partyLines(inv.to)}</div>
  </div>
  <table>
    <thead><tr><th>Description</th><th class="num">Qty</th><th class="num">Unit price</th><th class="num">Amount</th></tr></thead>
    <tbody>${rows}
    </tbody>
    <tfoot>
      ${totalRow('Subtotal', m(calc.subtotal))}
      ${calc.discount ? totalRow(`Discount (${calc.discountPercent}%)`, `-${m(calc.discount)}`) : ''}
      ${calc.tax ? totalRow(`Tax (${calc.taxPercent}%)`, m(calc.tax)) : ''}
      ${calc.shipping ? totalRow('Shipping', m(calc.shipping)) : ''}
      ${totalRow('Total', m(calc.total), 'grand')}
      ${calc.amountPaid ? totalRow('Amount paid', `-${m(calc.amountPaid)}`) : ''}
      ${calc.amountPaid ? totalRow('Balance due', m(calc.balanceDue), 'grand') : ''}
    </tfoot>
  </table>
  ${inv.notes ? `<p class="notes">${escapeHtml(inv.notes)}</p>` : ''}
</body>
</html>
`;
}

function renderText(inv) {
  const calc = calculateInvoice(inv);
  const currency = inv.currency || 'USD';
  const m = (n) => money(n, currency, inv.locale || 'en-US');
  const lines = [
    `INVOICE ${inv.number}`,
    inv.date ? `Issued: ${inv.date}` : null,
    inv.dueDate ? `Due:    ${inv.dueDate}` : null,
    '',
    `From:      ${inv.from.name}`,
    `Billed to: ${inv.to.name}`,
    '',
    ...calc.items.map(
      (i) => `${i.description}  x${i.quantity} @ ${m(i.unitPrice)} = ${m(i.lineTotal)}`,
    ),
    '',
    `Subtotal: ${m(calc.subtotal)}`,
  ];
  if (calc.discount) lines.push(`Discount (${calc.discountPercent}%): -${m(calc.discount)}`);
  if (calc.tax) lines.push(`Tax (${calc.taxPercent}%): ${m(calc.tax)}`);
  if (calc.shipping) lines.push(`Shipping: ${m(calc.shipping)}`);
  lines.push(`Total: ${m(calc.total)}`);
  if (calc.amountPaid) {
    lines.push(`Amount paid: -${m(calc.amountPaid)}`);
    lines.push(`Balance due: ${m(calc.balanceDue)}`);
  }
  if (inv.notes) lines.push('', inv.notes);
  return lines.filter((l) => l !== null).join('\n') + '\n';
}

module.exports = { validateInvoice, calculateInvoice, renderHtml, renderText, money, escapeHtml };
