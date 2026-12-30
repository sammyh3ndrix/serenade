// The Serenade logo as a real object: ground steel, lit from behind by an eclipse, colored only by heat.
import * as THREE from './vendor/three.js';
import { LETTERS, ORB } from './letters.js';

/**
 * Draws the logo on a canvas.
 *   only   just the S
 *   still  one frame, no motion
 *   clear  see-through background
 *   born   forge it from nothing: the eclipse lights, white heat runs out along the letters, then the steel cools
 *   at     start the forging this many seconds in
 *   rate   how many times faster than real time to forge
 * Returns { done, stop }: `done` resolves once it has cooled, `stop` frees the graphics memory.
 */
export function forge(canvas, { only = false, still = false, clear = false, born = false, at = 0, rate = 1 } = {}) {
const gl = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: clear, preserveDrawingBuffer: true });
gl.setPixelRatio(Math.min(2, devicePixelRatio)); gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.05;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(16, 1, 10, 9000), SX = -86, SY = -50, K = 1.62;
if (!clear) scene.background = new THREE.Color('#030406');
const heat = { value: 1e5 };

// A dark studio: metal only looks like metal when it has hard light and black to reflect.
function studio() {
  const s = new THREE.Scene(); s.background = new THREE.Color(0x020304);
  const lamp = (w, h, x, y, z, power, tint = '#ffffff') => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(tint).multiplyScalar(power), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  lamp(16, 1.5, 0, 7, 4, 15); lamp(16, .35, 0, 4.2, 8, 9); lamp(1.2, 12, -9, 0, 4, 9, '#dfeaff'); lamp(.8, 12, 9, 1, 3, 10, '#ffe9d2'); lamp(14, .9, 0, -7, 4, 3.5, '#a9c4ff'); lamp(7, 2.2, -2, 2.4, 10, 1.6, '#eef3ff'); lamp(9, .5, 2, -1.2, 10, 1.1, '#ffdcb0');
  return new THREE.PMREMGenerator(gl).fromScene(s, .012).texture;
}
scene.environment = studio();

// Wear: brushed grain, scratches and pits, used as relief so the light catches it.
function wear() {
  const c = document.createElement('canvas'), n = c.width = c.height = 2048, g = c.getContext('2d'); let seed = 9; const r = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  g.fillStyle = '#999'; g.fillRect(0, 0, n, n);
  for (let i = 0; i < 9000; i++) { g.strokeStyle = `rgba(${r() > .5 ? '255,255,255' : '0,0,0'},${r() * .07})`; g.lineWidth = .6 + r(); const x = r() * n, y = r() * n, l = 40 + r() * 260; g.beginPath(); g.moveTo(x, y); g.lineTo(x + l, y - l * .42); g.stroke(); }
  for (let i = 0; i < 260; i++) { g.strokeStyle = `rgba(0,0,0,${.25 + r() * .6})`; g.lineWidth = .6 + r() ** 4 * 5; const x = r() * n, y = r() * n, l = 60 + r() * 380, a = -.42 + (r() - .5) * .5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + l * Math.cos(a), y + l * Math.sin(a)); g.stroke(); }
  for (let i = 0; i < 1500; i++) { const x = r() * n, y = r() * n, q = .7 + r() ** 7 * 20; g.fillStyle = `rgba(0,0,0,${.35 + r() * .6})`; g.beginPath(); for (let k = 0; k < 9; k++) { const a = k / 9 * 6.283, d = q * (.45 + r() * .8); g.lineTo(x + Math.cos(a) * d * 1.4, y + Math.sin(a) * d); } g.fill(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / 260, 1 / 260); t.anisotropy = 8; return t;
}
const relief = wear();

const steel = new THREE.MeshPhysicalMaterial({ color: '#ffffff', metalness: 1, roughness: .2, bumpMap: relief, bumpScale: 1.6, roughnessMap: null, clearcoat: .25, clearcoatRoughness: .25, side: THREE.DoubleSide });
steel.onBeforeCompile = s => {
  s.uniforms.uHeat = heat;
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = (modelMatrix * vec4(position, 1.)).xyz;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
    varying vec3 vAt; uniform float uHeat;
    float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + 1.), f.x), f.y); }
    float fb(vec2 p){ return n2(p) * .55 + n2(p * 2.1) * .28 + n2(p * 4.3) * .17; }
    // Heat tint: the oxide bands steel shows as it gets further from a weld.
    vec3 temper(float d){
      vec3 raw = vec3(.70, .71, .73), straw = vec3(.93, .70, .32), bronze = vec3(.66, .27, .10), wine = vec3(.33, .06, .13), peacock = vec3(.05, .24, .62), ice = vec3(.30, .60, .70);
      vec3 c = mix(raw * .85, straw, smoothstep(26., 44., d)); c = mix(c, bronze, smoothstep(46., 60., d)); c = mix(c, wine, smoothstep(60., 70., d)); c = mix(c, peacock, smoothstep(69., 82., d));
      c = mix(c, ice, smoothstep(98., 150., d)); c = mix(c, straw * vec3(1., 1.02, 1.1), smoothstep(165., 235., d)); return mix(c, raw, smoothstep(260., 420., d));
    }`).replace('#include <color_fragment>', `#include <color_fragment>
    float away = length(vAt.xy - vec2(${SX}., ${SY}.)) + (fb(vAt.xy * .035) - .5) * 46. + (fb(vAt.xy * .16) - .5) * 14.;
    float behind = uHeat - away; if (behind < 0.) discard;
    float soot = smoothstep(.50, .74, fb(vAt.xy * .055 + 7.)); diffuseColor.rgb = temper(away) * (1. - soot * .55);`)
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nfloat hot = exp(-behind / 150.); totalEmissiveRadiance += vec3(pow(hot, 1.7) * 1.7, pow(hot, 6.5) * 2.2, pow(hot, 7.5) * 2.3);')
    // Letters are cut from curved plate, so the studio rolls across them instead of reflecting as one flat grey.
    .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif (vAt.x > -2.) { float roll = clamp((vAt.y + 50.) / 62., -1.2, 1.2); normal = normalize(normal + vec3(.10 * sin(vAt.x * .021 + vAt.y * .03), .52 * roll + .07 * (fb(vAt.xy * .03) - .5), 0.) * step(.6, normal.z)); }')
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(.15 + soot * .38 + fb(vAt.xy * .3) * .12, .05, 1.);');
};

// A ground blade: a ridge down the middle, hollowed faces, edges thinned to nothing.
function blade(pt, a, b, w, lift = 0, n = 260, m = 10) {
  const pos = [], uv = [], idx = [];
  for (const side of [1, -1]) { const base = pos.length / 3;
    for (let i = 0; i <= n; i++) { const u = a + (b - a) * i / n, [x, y] = pt(u), [x1, y1] = pt(u - 1e-3), [x2, y2] = pt(u + 1e-3), L = Math.hypot(x2 - x1, y2 - y1) || 1, nx = -(y2 - y1) / L, ny = (x2 - x1) / L, t = w(u) / 2;
      for (let j = 0; j <= m; j++) { const s = j / m, X = x + nx * t * s * side, Y = y + ny * t * s * side; pos.push(X, -Y, lift + t * 1.15 * (1 - s) ** 1.45); uv.push(X * K, -Y * K); } }
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const p = base + i * (m + 1) + j; side > 0 ? idx.push(p, p + 1, p + m + 1, p + 1, p + m + 2, p + m + 1) : idx.push(p, p + m + 1, p + 1, p + 1, p + m + 1, p + m + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  return new THREE.Mesh(g, steel);
}
const S = new THREE.Group(); S.position.set(SX, SY, 0); S.scale.setScalar(K); scene.add(S);
const over = u => Math.max(0, Math.abs(u) - 1), pt = u => [33 * Math.sin(Math.PI * u) * (1 + .55 * over(u)), 31 * (u - .1 * Math.sin(2 * Math.PI * u)) * (1 + .1 * over(u))], END = 1.46;
S.add(blade(pt, -END, END, u => Math.max(.02, 17.5 * (1 - (Math.abs(u) / END) ** 3.2) * (.86 + .14 * Math.cos(Math.PI * u))), 3));
for (const g of [1, -1]) for (const [u, p1, p2, t] of [[-.80, [-40, -36], [-46, -55], 12], [-.42, [-45, -10], [-57, 4], 10], [-1.12, [20, -50], [37, -58], 8.5]]) {
  const p0 = pt(u), q = s => [0, 1].map(k => g * ((1 - s) ** 2 * p0[k] + 2 * s * (1 - s) * p1[k] + s * s * p2[k])); S.add(blade(q, 0, 1, s => Math.max(.02, t * (1 - s) ** .8), -6, 70));
}
if (!only) for (const { o, h } of LETTERS) {
  const shape = new THREE.Shape(o.map(p => new THREE.Vector2(...p))); if (h.length) shape.holes.push(new THREE.Path(h.map(p => new THREE.Vector2(...p))));
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 5, bevelEnabled: true, bevelThickness: 6.5, bevelSize: 5.6, bevelOffset: -5.6, bevelSegments: 1 }); scene.add(new THREE.Mesh(geo, steel));
}

// Strings: wound steel, pulled tight. One has just been struck and is still moving.
const wire = new THREE.MeshStandardMaterial({ color: '#cfd6df', metalness: 1, roughness: .28, transparent: true }), glow = new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff3df').multiplyScalar(3.2), transparent: true, opacity: .75, blending: THREE.AdditiveBlending, depthWrite: false });
for (const g of [1, -1]) [-.70, -.57, -.44, -.31].forEach((u, i) => {
  const [x, y] = pt(u), x0 = g * x, x1 = g * [35.5, 38, 39, 38.5][i], Y = -g * y, struck = g === 1 && i === 1;
  for (let k = 0; k < (struck ? 9 : 1); k++) { const amp = struck ? (k - 4) / 4 * 2.9 : 0, curve = new THREE.CatmullRomCurve3(Array.from({ length: 25 }, (_, j) => new THREE.Vector3(x0 + (x1 - x0) * j / 24, Y + amp * Math.sin(Math.PI * j / 24), -3))), m = new THREE.Mesh(new THREE.TubeGeometry(curve, 48, struck ? .13 : .42, 6), struck ? Object.assign(glow.clone(), { opacity: k === 4 ? .8 : .5 - Math.abs(k - 4) * .1 }) : wire); m.userData.full = m.material.opacity; S.add(m); }
});

// The eclipse: a thin rim of light whose flares are a sound wave.
const sun = new THREE.Mesh(new THREE.PlaneGeometry(520, 520), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, lit: { value: 1 } }, vertexShader: 'varying vec2 v; void main(){ v = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `varying vec2 v; uniform float t, lit;
  void main(){ float r = length(v) / 39., a = atan(v.y, v.x), n = 120., k = floor(a / 6.28318 * n + .5), c = k / n * 6.28318, off = abs(a - c) * 39. * r;
    float wave = abs(sin(c * 3. + .6 + t * .3) * sin(c * 7. + 1.1 - t * .5) * .7 + sin(c * 13. + .4) * .35), len = .07 + wave * .46, up = (r - 1.) / len;
    float ray = step(1., r) * smoothstep(1., .0, up) * smoothstep(.62 * (1. - up) + .02, .12 * (1. - up), off);
    float rim = exp(-abs(r - 1.) * 70.) * 2.6, halo = r > 1. ? exp(-(r - 1.) * 5.) * .34 : exp((r - 1.) * 26.) * .5, lit = smoothstep(-1., 1., cos(a - .62)), side = .10 + .95 * lit * lit, flare = exp(-length(v - 39. * vec2(cos(.62), sin(.62))) * .13);
    vec3 hot = vec3(1., .95, .86), col = hot * (rim * side + ray * 1.5 * side) + mix(vec3(1., .72, .42), vec3(.35, .5, .8), smoothstep(1., 1.9, r)) * halo * side + hot * flare * 1.1 * smoothstep(.93, 1.01, r);
    gl_FragColor = vec4(col * lit, 1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    float a1 = max(gl_FragColor.r, max(gl_FragColor.g, gl_FragColor.b)); gl_FragColor = vec4(gl_FragColor.rgb / max(a1, 1e-4), a1);
  }` }));
sun.position.z = -9; S.add(sun);
const disc = new THREE.Mesh(new THREE.CircleGeometry(39, 96), new THREE.MeshBasicMaterial({ color: '#030406', transparent: true, depthWrite: false })); disc.position.z = -9.5; disc.renderOrder = -1; S.add(disc);
const back = new THREE.PointLight('#fff1dc', 26000, 0, 2); back.position.set(SX + 40, SY + 40, 26); scene.add(back);
if (!only) { const ball = new THREE.Mesh(new THREE.SphereGeometry(9.5, 48, 32), steel); ball.position.set(ORB[0], ORB[1], 6); scene.add(ball); }

const look = { x: 0, y: 0 }, BORN = 3.6; let age = at, last = 0, drawn = 0, on = true, finish; const done = new Promise(r => { finish = r; });
function frame(now) {
  if (!on) return;
  // Count time in small steps, so a slow first frame can't skip the forging.
  const dt = last ? Math.min(drawn++ < 3 ? .03 : .12, (now - last) / 1000) : 0; last = now; age += dt * (born && age < BORN ? rate : 1);
  const w = canvas.clientWidth, h = canvas.clientHeight, [x0, x1] = only ? [SX - 135, SX + 135] : [-238, 790], W = x1 - x0, H = only ? 270 : 300, cx = (x0 + x1) / 2, cy = SY; if (canvas.width !== Math.round(w * gl.getPixelRatio()) || canvas.height !== Math.round(h * gl.getPixelRatio())) gl.setSize(w, h, false); camera.aspect = w / h;
  const half = Math.tan(camera.fov * Math.PI / 360), z = Math.max(H / 2 / half, W / 2 / half / camera.aspect), idle = still || born ? 0 : age, k = Math.min(1, age / BORN), sweep = born ? (1 - k) ** 2 : 0;
  camera.position.set(cx + look.x * z * .16 - z * .03, cy + look.y * z * .12 - z * .05, z); camera.lookAt(cx, cy, 0); camera.updateProjectionMatrix();
  scene.environmentRotation.set(.1 + Math.sin(idle * .5) * .22 - look.y * .4 + sweep * .7, .25 + Math.sin(idle * .33) * .45 + look.x * .7 - sweep * 1.1, 0);
  if (born) { heat.value = 1900 * Math.max(0, (age - .35) / BORN) ** 1.35; const lit = THREE.MathUtils.smoothstep(age, 0, .7), strung = THREE.MathUtils.smoothstep(age, .9, 1.5); sun.material.uniforms.lit.value = lit * (1 + 1.2 * Math.exp(-((age - .75) ** 2) * 14)); disc.material.opacity = lit; back.intensity = 26000 * lit; S.traverse(o => { if (o.userData.full) o.material.opacity = o.userData.full * strung; }); if (age >= BORN) finish(); }
  sun.material.uniforms.t.value = still ? 0 : age - (born ? BORN : 0); gl.render(scene, camera); if (!still) requestAnimationFrame(frame);
}
const move = e => { look.x += ((e.clientX / innerWidth - .5) - look.x) * .12; look.y += ((.5 - e.clientY / innerHeight) - look.y) * .12; };
if (!still && !born) addEventListener('pointermove', move); else if (still) addEventListener('resize', () => requestAnimationFrame(frame));
requestAnimationFrame(frame);
return { done, stop() { on = false; removeEventListener('pointermove', move); gl.dispose(); gl.forceContextLoss(); } };
}
