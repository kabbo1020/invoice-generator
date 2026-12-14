#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { renderHtml, renderText } = require('./invoice');

function usage() {
  console.log(`Invoice Generator - make a clean invoice from a JSON file

Usage:
  node src/cli.js <invoice.json> [--out invoice.html] [--text]

Options:
  --out <file>   Write the HTML invoice to this file
                 (default: <invoice-name>.html next to the JSON file)
  --text         Print a plain-text invoice instead of writing HTML
  --help         Show this help

Example:
  node src/cli.js examples/invoice.json --out my-invoice.html
Then open my-invoice.html in a browser and print / save as PDF.`);
}

function main(argv) {
  const args = argv.slice(2);
  if (args.includes('--help') || args.length === 0) {
    usage();
    return args.length === 0 ? 1 : 0;
  }
  const input = args.find((a) => !a.startsWith('--'));
  const text = args.includes('--text');
  const outIndex = args.indexOf('--out');
  const out = outIndex >= 0 ? args[outIndex + 1] : null;
  if (!input) {
    console.error('Error: give an invoice JSON file. Try --help.');
    return 1;
  }

  let invoice;
  try {
    invoice = JSON.parse(fs.readFileSync(input, 'utf8'));
  } catch (err) {
    console.error(`Error: could not read ${input}: ${err.message}`);
    return 1;
  }

  try {
    if (text) {
      process.stdout.write(renderText(invoice));
      return 0;
    }
    const target = out || path.join(
      path.dirname(path.resolve(input)),
      `${path.basename(input, path.extname(input))}.html`,
    );
    fs.writeFileSync(target, renderHtml(invoice));
    console.log(`Invoice written to ${target}`);
    console.log('Open it in a browser, then print or save as PDF to send it.');
    return 0;
  } catch (err) {
    console.error(`Error: ${err.message}`);
    return 1;
  }
}

if (require.main === module) {
  process.exit(main(process.argv));
}

module.exports = { main };
