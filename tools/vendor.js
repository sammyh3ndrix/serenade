// Bundles the parts of Three.js the site uses into public/vendor/three.js. Run `npm run vendor` after using a new THREE class.
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = new URL('../', import.meta.url), names = new Set();
for (const file of readdirSync(new URL('public/', root)).filter(f => f.endsWith('.js'))) for (const [, name] of readFileSync(new URL('public/' + file, root), 'utf8').matchAll(/\bTHREE\.(\w+)/g)) names.add(name);
const addons = { OrbitControls: 'controls', EffectComposer: 'postprocessing', RenderPass: 'postprocessing', UnrealBloomPass: 'postprocessing', OutputPass: 'postprocessing', ShaderPass: 'postprocessing' };
const contents = `export { ${[...names].sort().join(', ')} } from 'three';\n` + Object.entries(addons).map(([name, dir]) => `export { ${name} } from 'three/addons/${dir}/${name}.js';`).join('\n');
const { metafile } = await build({ stdin: { contents, resolveDir: fileURLToPath(root) }, bundle: true, minify: true, format: 'esm', target: 'es2022', legalComments: 'none', banner: { js: '/* Three.js, MIT license: see LICENSE-three.txt */' }, outfile: fileURLToPath(new URL('public/vendor/three.js', root)), metafile: true });
console.log(names.size, 'classes,', Math.round(Object.values(metafile.outputs)[0].bytes / 1024), 'KB');
