// Fastest nested JSON flattener to dotted CSV.
// Reads /input/<id>.in, writes the table to /output/<id>.out as UTF-8 with LF line ends.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';

const inDir = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const file = readdirSync(inDir).find((name) => name.endsWith('.in')) ?? readdirSync(inDir)[0];
const id = file.endsWith('.in') ? file.slice(0, -3) : file;

const rows = JSON.parse(readFileSync(inDir + '/' + file, 'utf8'));

function formatCell(value) {
  if (value === null) return '';
  if (typeof value === 'string') return value;
  return JSON.stringify(value);
}

function flatten(node, prefix, cells) {
  const keys = Object.keys(node);
  for (let i = 0; i < keys.length; i++) {
    const key = keys[i];
    const value = node[key];
    const name = prefix === '' ? key : prefix + '.' + key;
    if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
      flatten(value, name, cells);
    } else {
      cells.set(name, formatCell(value));
    }
  }
}

const seen = new Set();
const flat = new Array(rows.length);
for (let r = 0; r < rows.length; r++) {
  const cells = new Map();
  flatten(rows[r], '', cells);
  flat[r] = cells;
  for (const name of cells.keys()) seen.add(name);
}
const header = [...seen].sort();

const QUOTE = /[",\n\r]/;
function field(text) {
  return QUOTE.test(text) ? '"' + text.replace(/"/g, '""') + '"' : text;
}

const out = new Array(flat.length + 1);
out[0] = header.map(field).join(',');
for (let r = 0; r < flat.length; r++) {
  const cells = flat[r];
  const line = new Array(header.length);
  for (let c = 0; c < header.length; c++) {
    const value = cells.get(header[c]);
    line[c] = value === undefined ? '' : field(value);
  }
  out[r + 1] = line.join(',');
}

writeFileSync(outDir + '/' + id + '.out', out.join('\n') + '\n');
