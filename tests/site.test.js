import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = new URL('../public/', import.meta.url), read = p => readFileSync(new URL(p, root), 'utf8');
const pages = ['index.html', 'classic/index.html'];
const scripts = [...readdirSync(root), ...readdirSync(new URL('classic/', root)).map(f => 'classic/' + f)].filter(f => f.endsWith('.js'));

test('every local file the pages, styles and scripts point to is published', () => {
  const refs = [];
  for (const p of pages) for (const [, r] of read(p).matchAll(/(?:src|href|srcset)="([^"#]+)"/g)) refs.push([p, r]);
  for (const p of ['style.css', 'classic/style.css']) for (const [, r] of read(p).matchAll(/url\(([^)]+)\)/g)) refs.push([p, r]);
  for (const p of scripts) for (const [, r] of read(p).matchAll(/(?:^import .* from |^export .* from |fetch\()'([^']+)'/gm)) refs.push([p, r]);
  const local = refs.filter(([, r]) => !/^(https?:|data:)/.test(r));
  assert.ok(local.length > 20);
  for (const [from, r] of local) { const url = new URL(r, new URL(from, root)); assert.ok(url.href.startsWith(root.href) && existsSync(url), `${from} points to ${r}`); }
});

test('nothing depends on node_modules or the site sitting at the domain root', () => {
  for (const p of [...pages, ...scripts, 'style.css']) assert.doesNotMatch(read(p), /node_modules|(?:src|href)="\/|from '\//, p);
});

test('the bundled Three.js has every class the site uses', async () => {
  const three = await import('../public/vendor/three.js');
  for (const p of scripts) for (const [, name] of read(p).matchAll(/\bTHREE\.(\w+)/g)) assert.ok(name in three, `${p} uses THREE.${name}: run npm run vendor`);
});

test('the share image exists at the address link previews use', () => {
  const [, url] = read('index.html').match(/og:image" content="https:\/\/sammyh3ndrix\.github\.io\/serenade\/([^"]+)"/);
  assert.ok(existsSync(new URL(url, root)));
});

test('publishing gives every script, style and data file a fresh address', () => {
  const out = mkdtempSync(join(tmpdir(), 'serenade-'));
  try {
    execFileSync(process.execPath, [fileURLToPath(new URL('../tools/stamp.js', import.meta.url)), 'abc123', out]);
    for (const p of [...pages, ...scripts]) {
      const old = readFileSync(join(out, p), 'utf8').match(/(?:from |import\(|fetch\(|src=|href=)['"](?!https?:|[^'"]*vendor\/)[^'"]*\.(?:js|css|json)['"]/g);
      assert.equal(old, null, p);
    }
  } finally { rmSync(out, { recursive: true, force: true }); }
});
