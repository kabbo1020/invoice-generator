# Invoice Generator — clean invoices from a JSON file

Invoice Generator is a free, offline **invoice maker for freelancers and
small businesses**. Describe the invoice in a small JSON file — who it is
from, who it is for, the items — and get a clean, print-ready HTML invoice
(open it in a browser, print or save as PDF) or a plain-text invoice for
email. Discount, tax, shipping, amount already paid and the balance due are
calculated for you. Zero dependencies, no account, no watermark.

## Features

- **Automatic totals** — line totals, subtotal, percentage discount,
  percentage tax (on the discounted amount), shipping, amount paid and
  balance due, all rounded to cents
- **Print-ready HTML** — one standalone file, no external assets; prints
  neatly or saves as PDF from any browser
- **Plain-text mode** — paste the invoice straight into an email or chat
- **Any currency** — `USD`, `EUR`, `BDT`, `INR`… formatted with `Intl`
- **Clear validation** — missing fields and bad numbers are reported all at
  once, in plain language, instead of producing a broken invoice
- **Safe output** — all text is HTML-escaped, so client names with `<` or
  `&` cannot break the page
- **Zero dependencies** — Node.js 18+ only

## Setup

```bash
git clone https://github.com/kabbo1020/invoice-generator.git
cd invoice-generator
node src/cli.js --help
```

Nothing to install (`npm install` is not needed).

## Usage

Copy `examples/invoice.json`, edit it with your details, then:

```bash
# HTML invoice (open in browser -> Print -> Save as PDF)
node src/cli.js examples/invoice.json --out my-invoice.html

# Or plain text, straight to your terminal / email
node src/cli.js examples/invoice.json --text
```

### Invoice format

```json
{
  "number": "INV-2026-001",
  "date": "2026-12-14",
  "dueDate": "2026-12-28",
  "currency": "USD",
  "from": { "name": "Your Name / Business", "email": "you@example.com" },
  "to":   { "name": "Client Name", "email": "client@example.com" },
  "items": [
    { "description": "Website design", "quantity": 1, "unitPrice": 300 },
    { "description": "Extra revision (per hour)", "quantity": 2.5, "unitPrice": 40 }
  ],
  "discountPercent": 10,
  "taxPercent": 5,
  "shipping": 0,
  "amountPaid": 100,
  "notes": "Thank you for your business."
}
```

Only `number`, `from.name`, `to.name` and a non-empty `items` list are
required; everything else is optional. Quantities can be fractional (hours,
kilograms), and `from`/`to` also accept `address` and `phone`.

## Who it helps

Freelancers, tutors, repair shops, online sellers and anyone who bills
clients but does not want a paid invoicing subscription or a spreadsheet
template that breaks its own formulas.

## Tests

```bash
npm test
```

## Keywords

invoice generator, invoice maker, billing, freelancer invoice, small business,
receipt, quotation, tax invoice, PDF invoice, Node.js CLI, JavaScript,
offline invoicing tool, balance due, payment request

## License

MIT — see [LICENSE](LICENSE).
