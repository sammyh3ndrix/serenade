// Puts Google's hand tracker (MediaPipe Tasks, Apache 2.0) in public/vendor/hands. Usage: npm pack @mediapipe/tasks-vision@1.5.0, unpack it, then node tools/vendor_hands.js <the unpacked "package" folder>
// Two changes are made to vision.js: its usage reports to Google are switched off, and the link to its source map is dropped.
// hand_landmarker.task, the trained model, comes from https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const from = process.argv[2], to = fileURLToPath(new URL('../public/vendor/hands/', import.meta.url)); if (!from) throw new Error('Usage: node tools/vendor_hands.js <package folder>');
mkdirSync(to, { recursive: true }); let code = readFileSync(join(from, 'vision_bundle.mjs'), 'utf8');
const swap = (find, put) => { if (code.split(find).length !== 2) throw new Error(`Expected this once in vision_bundle.mjs: ${find}`); code = code.replace(find, () => put); };
swap('flush(t,e){if(this.error)', 'flush(t,e){this.j=[];return t?.();if(this.error)'); swap('url:"https://odml.pa.googleapis.com/v1/log"', 'url:""'); code = code.replace(/^\/\/# sourceMappingURL.*$/m, '');
writeFileSync(join(to, 'vision.js'), '/* MediaPipe Tasks Vision, Apache 2.0: see LICENSE.txt. Changed for Serenade: usage reports are switched off. */\n' + code);
for (const [a, b] of [['wasm/vision_wasm_internal.js'], ['wasm/vision_wasm_internal.wasm'], ['LICENSE', 'LICENSE.txt'], ['NOTICE', 'NOTICE.txt']]) copyFileSync(join(from, a), join(to, b ?? a.split('/').pop()));
