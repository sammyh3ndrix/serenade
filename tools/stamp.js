// Copies public/ to a folder for publishing, adding ?v=<version> to every script, style and data address.
// Browsers keep files for ten minutes, so without this a visitor can get a mix of old and new ones after an update.
// Usage: node tools/stamp.js <version> <output folder>
import { cpSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [version, out] = process.argv.slice(2);
if (!/^\w+$/.test(version ?? '') || !out) throw new Error('Usage: node tools/stamp.js <version> <output folder>');
cpSync(new URL('../public/', import.meta.url), out, { recursive: true });
// A quoted relative path to one of our own files. The vendored library, fonts and logos rarely change, so they stay cached.
const OURS = /(['"])((?:\.{1,2}\/)*(?:data\/)?[\w-]+\.(?:js|css|json))\1/g;
let count = 0;
for (const file of readdirSync(out, { recursive: true }).map(String)) {
  if (!/\.(js|html)$/.test(file) || /^(vendor|logo)[\\/]/.test(file)) continue;
  const path = join(out, file), text = readFileSync(path, 'utf8');
  writeFileSync(path, text.replace(OURS, (_, q, url) => { count++; return `${q}${url}?v=${version}${q}`; }));
}
console.log(`${count} addresses stamped with ${version}`);
