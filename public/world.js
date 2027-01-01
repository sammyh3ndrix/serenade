// The 3D world. Knows nothing about panels or search: it is told what to show and reports what was picked.
import * as THREE from './vendor/three.js';
import { OrbitControls, EffectComposer, RenderPass, UnrealBloomPass, OutputPass, ShaderPass } from './vendor/three.js';
import { fingers, lean } from './touch.js';
import * as glsl from './shaders.js';
import { createPlaces, placeOf, spaceOf, WORLDS } from './places.js';

const SAMPLES = 40, ROWS = 256, NODES = 96, SATS = 900, FIBRES = 5;
export const HUES = { p: '#b9ccff', r: '#ff5526', e: '#2fdcb0', w: '#ffb638' };
const color = Object.fromEntries(Object.entries(HUES).map(([k, v]) => [k, new THREE.Color(v)]));
const UP = new THREE.Vector3(0, 1, 0), HIDE = new THREE.Matrix4().makeScale(0, 0, 0);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
const ease = t => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2, out = t => 1 - (1 - t) ** 4;
const rnd = seed => { const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

function onHelix(y, strand, v = new THREE.Vector3()) {
  const r = 2.5 * Math.sin(Math.min(1, Math.abs(y) / 1.8) * Math.PI / 2), a = y * .75 + (strand ? Math.PI : 0);
  return v.set(r * Math.cos(a), y, r * Math.sin(a));
}

// Splits a solid into thin floating plates, one per face.
function shatter(solid, thick = .1, shrink = .9) {
  const src = solid.index ? solid.toNonIndexed() : solid, p = src.attributes.position, faces = p.count / 3;
  const pos = [], nor = [], mid = [], face = [], inner = [], v = [0, 1, 2].map(() => new THREE.Vector3());
  for (let f = 0; f < faces; f++) {
    v.forEach((q, i) => q.fromBufferAttribute(p, f * 3 + i));
    const m = v[0].clone().add(v[1]).add(v[2]).divideScalar(3), top = v.map(q => q.clone().lerp(m, 1 - shrink)), low = top.map(q => q.clone().multiplyScalar(1 - thick));
    const tri = (a, b, c, ia, ib, ic) => {
      const n = b.clone().sub(a).cross(c.clone().sub(a)).normalize();
      for (const [q, k] of [[a, ia], [b, ib], [c, ic]]) { pos.push(...q); nor.push(...n); mid.push(...m); face.push(rnd(f + 3)); inner.push(k); }
    };
    tri(...top, 0, 0, 0); tri(low[0], low[2], low[1], 1, 1, 1);
    for (let i = 0; i < 3; i++) { const j = (i + 1) % 3; tri(top[i], low[i], low[j], 0, 1, 1); tri(top[i], low[j], top[j], 0, 1, 0); }
  }
  const g = new THREE.BufferGeometry();
  for (const [name, data, n] of [['position', pos, 3], ['normal', nor, 3], ['aMid', mid, 3], ['aFace', face, 1], ['aInner', inner, 1]]) g.setAttribute(name, new THREE.Float32BufferAttribute(data, n));
  return g;
}

function cloudTexture(size = 512) {
  const half = size / 2, data = new Uint8Array(size * size), grid = Array.from({ length: 64 * 64 }, (_, i) => rnd(i + 9));
  const value = (x, y) => { const X = Math.floor(x), Y = Math.floor(y), s = t => t * t * (3 - 2 * t), at = (a, b) => grid[(a & 63) + (b & 63) * 64]; return lerp(lerp(at(X, Y), at(X + 1, Y), s(x - X)), lerp(at(X, Y + 1), at(X + 1, Y + 1), s(x - X)), s(y - Y)); };
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = (x % half) / half - .5, v = (y % half) / half - .5, k = (x >= half ? 17 : 0) + (y >= half ? 31 : 0);
    let n = 0, a = .5, f = 4;
    for (let o = 0; o < 6; o++) { n += a * value(u * f + k + 20, v * f + k + 20); a *= .52; f *= 2.05; }
    data[y * size + x] = 255 * clamp((n - .30 - Math.hypot(u, v) * 1.05 + .28) * 1.9) * clamp((.5 - Math.hypot(u, v)) * 7);
  }
  const t = new THREE.DataTexture(data, size, size, THREE.RedFormat);
  t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}

export function createWorld(canvas, { calm = false, small = { matches: false }, names = null, onFrame = () => {}, onZoom = () => {}, free = () => false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(34, 1, .1, 200);
  const controls = new OrbitControls(camera, canvas);
  Object.assign(controls, { enableDamping: true, dampingFactor: .05, enablePan: false, minDistance: 3, maxDistance: 70, autoRotate: !calm, autoRotateSpeed: .32, minPolarAngle: .06, maxPolarAngle: Math.PI - .06, rotateSpeed: .6 });

  const tex = (w, h) => { const t = new THREE.DataTexture(new Float32Array(w * h * 4), w, h, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; return t; };
  const curve = tex(SAMPLES, ROWS), meta = tex(2, ROWS);
  const U = { uTime: { value: 0 }, uKick: { value: 0 }, uSnare: { value: 0 }, uScale: { value: 800 }, uCurve: { value: curve }, uMeta: { value: meta },
    uFog: { value: new THREE.Vector2(20, 60) }, uFogColor: { value: new THREE.Color('#070919') }, uColor: { value: color.p.clone() }, uUnder: { value: color.r.clone() },
    uMoon: { value: new THREE.Vector3(0, .25, -1).normalize() }, uAmount: { value: 0 }, uShift: { value: new THREE.Vector3() }, uEnv: { value: new THREE.Vector3() }, uGround: { value: -16 }, uBeats: { value: new THREE.Vector4(9, 9, 9, 9) },
    // What the clouds hear: uFlow is their own clock, uBass a held low note, uTone the tune (height, loudness), uHat the cymbals, uBolt where a snare lights up.
    uFlow: { value: 0 }, uBass: { value: 0 }, uTone: { value: new THREE.Vector2(.5, 0) }, uHat: { value: 0 }, uBolt: { value: new THREE.Vector2(6, 0) },
    uTop: { value: new THREE.Color() }, uLow: { value: new THREE.Color() }, uHaze: { value: new THREE.Color() }, uMoonTint: { value: new THREE.Color() }, uAurora: { value: 0 }, uShafts: { value: 0 }, uSize: { value: .235 }, uBands: { value: 0 }, uRing: { value: 0 }, uMoons: { value: 0 }, uTilt: { value: 0 }, uSeed: { value: 0 }, uLoft: { value: .42 }, uLit: { value: new THREE.Color() }, uMap: { value: cloudTexture() } };
  U.uLeast = { value: 0 }; // the smallest a point of light may be drawn, so none of them flickers between pixels
  const phone = small.matches, material = (src, extra = {}) => new THREE.ShaderMaterial({ ...src, uniforms: { ...U }, defines: { SAMPLES, STEPS: phone ? 11 : 16 }, ...extra });
  const add = { blending: THREE.AdditiveBlending, depthWrite: false, transparent: true };
  const put = (geometry, mat, order = 0) => { const m = new THREE.Mesh(geometry, mat); m.frustumCulled = false; m.renderOrder = order; scene.add(m); return m; };

  // The sky is the dearest thing to draw and the softest to look at, so a phone paints it at half size and spends the rest on sharp edges.
  const dome = put(new THREE.SphereGeometry(50, 32, 20), material(glsl.sky, { side: THREE.BackSide, depthWrite: false }), -10);
  let heaven = null, backdrop = null;
  if (phone) {
    heaven = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false }); backdrop = new THREE.Scene(); backdrop.add(dome);
    put(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ ...glsl.backdrop, uniforms: { uSky: { value: heaven.texture } }, depthWrite: false, depthTest: false }), -10);
  }

  const places = createPlaces(scene, U, HUES);
  let envFrom = new THREE.Vector3(), groundGoal = -16;

  /* cables */
  const cableGeo = new THREE.InstancedBufferGeometry(), RING = 7, verts = [], index = [];
  for (let i = 0; i < SAMPLES; i++) for (let j = 0; j <= RING; j++) verts.push(i / (SAMPLES - 1), j / RING * Math.PI * 2, 0);
  for (let i = 0; i < SAMPLES - 1; i++) for (let j = 0; j < RING; j++) { const a = i * (RING + 1) + j, b = a + RING + 1; index.push(a, b, a + 1, b, b + 1, a + 1); }
  cableGeo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3)); cableGeo.setIndex(index);
  const which = new THREE.InstancedBufferAttribute(new Float32Array(ROWS * FIBRES * 2), 2);
  cableGeo.setAttribute('aWhich', which);
  put(cableGeo, material(glsl.cable, { side: THREE.DoubleSide }));

  /* sparks that travel the cables */
  const SPARKS = phone ? 2400 : 7000, sparkGeo = new THREE.BufferGeometry(), sparkAt = new THREE.Float32BufferAttribute(Array.from({ length: SPARKS * 4 }, (_, i) => rnd(i * 1.37)), 4);
  sparkGeo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(SPARKS * 3), 3)); sparkGeo.setAttribute('aSpark', sparkAt);
  const sparkPoints = new THREE.Points(sparkGeo, material(glsl.sparks, add)); sparkPoints.frustumCulled = false; sparkPoints.renderOrder = 4; scene.add(sparkPoints);

  /* node parts */
  const instanced = (geo, mat, count, order = 0) => {
    const m = new THREE.InstancedMesh(geo, mat, count);
    m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(count * 3), 3);
    geo.setAttribute('aOpen', m.open = new THREE.InstancedBufferAttribute(new Float32Array(count), 1));
    geo.setAttribute('aSeed', m.seed = new THREE.InstancedBufferAttribute(new Float32Array(count), 1));
    m.frustumCulled = false; m.renderOrder = order; m.count = 0; scene.add(m);
    return m;
  };
  const place = (m, matrix, c, seed = 0, open = 0) => { const i = m.count++; if (i >= m.instanceMatrix.count) { m.count--; return; } m.setMatrixAt(i, matrix); c.toArray(m.instanceColor.array, i * 3); m.seed.array[i] = seed; m.open.array[i] = open; };
  const flush = m => { m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = m.seed.needsUpdate = m.open.needsUpdate = true; };
  const spike = new THREE.OctahedronGeometry(1, 1); spike.scale(.8, 1.3, .8);
  // Each family is built differently: moon-rock, machined blocks, long crystals, cut brass.
  const shells = { p: new THREE.IcosahedronGeometry(1, 1), r: new THREE.BoxGeometry(1.35, 1.35, 1.35, 2, 2, 2), e: spike, w: new THREE.DodecahedronGeometry(1, 0) };
  const shell = Object.fromEntries(Object.entries(shells).map(([k, g]) => [k, instanced(shatter(g), material(glsl.plates, { side: THREE.DoubleSide }), NODES)]));
  const cores = instanced(new THREE.IcosahedronGeometry(1, 3), material(glsl.core), NODES);
  const rings = instanced(new THREE.TorusGeometry(1, .009, 5, 90), material(glsl.ring, add), NODES * 3, 3);
  const bits = { p: instanced(shatter(new THREE.IcosahedronGeometry(1, 0), .3), material(glsl.plates, { side: THREE.DoubleSide }), SATS), r: instanced(shatter(new THREE.BoxGeometry(1.2, 1.2, 1.2), .3), material(glsl.plates, { side: THREE.DoubleSide }), SATS), e: instanced(shatter(new THREE.OctahedronGeometry(1.2, 0), .3), material(glsl.plates, { side: THREE.DoubleSide }), SATS), w: instanced(shatter(new THREE.TetrahedronGeometry(1.3, 0), .3), material(glsl.plates, { side: THREE.DoubleSide }), SATS) };
  const all = [...Object.values(shell), cores, rings, ...Object.values(bits)];
  const wires = new THREE.BufferGeometry(), WIRES = SATS * 4;
  wires.setAttribute('position', new THREE.BufferAttribute(new Float32Array(WIRES * 3), 3)); wires.setAttribute('color', new THREE.BufferAttribute(new Float32Array(WIRES * 3), 3));
  const wireMesh = new THREE.LineSegments(wires, new THREE.LineBasicMaterial({ vertexColors: true, ...add })); wireMesh.frustumCulled = false; wireMesh.renderOrder = 2; scene.add(wireMesh);
  const heart = put(new THREE.IcosahedronGeometry(1, 5), material(glsl.orb));

  /* weather */
  const PUFFS = 90, puffGeo = new THREE.InstancedBufferGeometry(), plane = new THREE.PlaneGeometry(1, 1), puffs = [], kinds = [];
  puffGeo.index = plane.index; puffGeo.setAttribute('position', plane.attributes.position);
  for (let i = 0; i < PUFFS; i++) {
    const a = i * 2.39996, r = 3.1 + 21 * (i / PUFFS) ** .62;
    puffs.push(r * Math.cos(a), -1.5 + (rnd(i) - .5) * .8 - r * .05, r * Math.sin(a), 2.6 + r * .3 + rnd(i + 50) * 1.6); kinds.push(.6 + rnd(i + 99) * .8, rnd(i + 7));
  }
  puffGeo.setAttribute('aPuff', new THREE.InstancedBufferAttribute(new Float32Array(puffs), 4)); puffGeo.setAttribute('aKind', new THREE.InstancedBufferAttribute(new Float32Array(kinds), 2));
  const weather = put(puffGeo, material(glsl.clouds, { transparent: true, depthWrite: false }), 5);
  const DUST = phone ? 420 : 1500, dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: DUST * 3 }, (_, i) => (rnd(i + .5) - .5) * [36, 28, 36][i % 3]), 3));
  dustGeo.setAttribute('aSeed', new THREE.Float32BufferAttribute(Array.from({ length: DUST }, (_, i) => rnd(i + 1234)), 1));
  const motes = new THREE.Points(dustGeo, material(glsl.dust, add)); motes.frustumCulled = false; motes.renderOrder = 6; scene.add(motes);

  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 }));
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), .36, .6, .85), grade = new ShaderPass(glsl.grade); if (phone) grade.uniforms.uGrain.value = 0;
  const pass = new RenderPass(scene, camera); let stage = null; composer.addPass(pass); composer.addPass(bloom); composer.addPass(new OutputPass()); composer.addPass(grade);

  /* state */
  let nodes = new Map(), links = [], view = null, morph = 1, morphGoal = 1, age = 9, focusNode = null, hover = null;
  let resting = false; // while something covers the whole map
  let fly = null, span = { helix: [0, 0], tree: [0, 0] }, live = 0, music = { on: false, bass: 0, tone: 0, at: .5 }, pad = { right: 0, left: 0, top: 0, bottom: 0 }, quality = 0, slow = 0, smooth = 0, retries = 4, trial = null, capped = false, paused = false;
  let held = null, hands = null; const ray = new THREE.Vector3();
  const tmp = new THREE.Vector3(), S = new THREE.Vector3(), E = new THREE.Vector3(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Z = new THREE.Vector3(), eu = new THREE.Euler();

  const point = (id, helixAt, treeAt, role, size, sats) => {
    const n = { id, helix: helixAt, tree: treeAt, cur: new THREE.Vector3(), from: new THREE.Vector3(), color: color[role].clone(), goal: color[role], role, size, seed: rnd(id + 1), hover: 0, life: 0, dying: false, sats: [], off: new THREE.Vector3() };
    for (let i = 0; i < sats; i++) {
      const k = id * 13 + i, axis = new THREE.Vector3(rnd(k) - .5, 1.1, rnd(k + 5) - .5).normalize(), side = new THREE.Vector3(1, 0, 0).cross(axis).normalize();
      n.sats.push({ axis, side, fore: axis.clone().cross(side), r: size * (1.7 + 1.6 * rnd(k + 3)), a: i / sats * 6.283 + rnd(k + 8), speed: (.1 + .25 * rnd(k + 2)) * (rnd(k + 6) > .3 ? 1 : -1), size: size * (.1 + .13 * rnd(k + 4)), tilt: (rnd(k + 7) - .5) * 1.2, at: new THREE.Vector3() });
    }
    return n;
  };
  const deviation = f => { const a = new Float32Array(SAMPLES * 3), p0 = f(0).clone(), p1 = f(1).clone(); for (let i = 0; i < SAMPLES; i++) { const t = i / (SAMPLES - 1), p = f(t); for (const [k, c] of ['x', 'y', 'z'].entries()) a[i * 3 + k] = p[c] - lerp(p0[c], p1[c], t); } return a; };
  const flat = new Float32Array(SAMPLES * 3);

  // from: the node being flown to, already on screen. Everything is re-centred on it so the move is seamless.
  function show(graph, next, fromId = null) {
    const old = nodes, shift = old.get(fromId)?.cur.clone() ?? new THREE.Vector3();
    for (const n of old.values()) { n.cur.sub(shift); n.from.copy(n.cur); }
    for (const l of links) { l.dying = true; for (const e of l.ends) { if (e.virtual) { e.cur.sub(shift); e.from.copy(e.cur); e.dying = true; } } }
    camera.position.sub(shift); controls.target.sub(shift); U.uShift.value.sub(shift); envFrom.copy(U.uEnv.value.sub(shift));
    view = next; nodes = new Map();
    for (const id of next.ids) {
      const g = graph.nodes[id], [y, strand] = next.helix.get(id), main = id === next.focus, role = next.role.get(id), size = main ? 1.15 : clamp(.24 + .05 * Math.log2(1 + g.links), .27, .5);
      const n = point(id, onHelix(y, strand), new THREE.Vector3(...next.tree.get(id)), role, size, main ? 14 : clamp(g.kids.length, 2, 9));
      const was = old.get(id);
      if (was) { n.from.copy(was.cur); n.color.copy(was.color); n.life = was.life; }
      nodes.set(id, n);
    }
    focusNode = nodes.get(next.focus);
    const gone = [...old.values()].filter(n => !nodes.has(n.id) || n.dying);
    // A link that is leaving keeps the old node objects, which stop following the new layout.
    for (const n of old.values()) { n.dying = true; }
    links = links.filter(l => l.life > .02);
    const fresh = [], helixNode = (y, s) => { const n = point(9000 + fresh.length, onHelix(y, s), onHelix(y, s), 'p', 0, 0); n.virtual = true; return n; };
    const chain = new Map(), tails = [];
    for (const s of [0, 1]) for (const sign of [-1, 1]) {
      let last = focusNode, lastY = 0;
      const line = next.ids.filter(i => i !== next.focus && next.helix.get(i)[1] === s && Math.sign(next.helix.get(i)[0]) === sign).sort((a, b) => Math.abs(next.helix.get(a)[0]) - Math.abs(next.helix.get(b)[0]));
      for (const id of line) { const y = next.helix.get(id)[0]; chain.set(id, { prev: last, y0: lastY, y1: y, s }); last = nodes.get(id); lastY = y; }
      const end = sign > 0 ? next.above : -next.beneath;
      if (Math.abs(end) - Math.abs(lastY) > .1) tails.push({ last, y0: lastY, y1: end, s });
    }
    const helixRun = (y0, y1, s) => deviation(t => onHelix(lerp(y0, y1, t), s, tmp));
    const newer = id => next.role.get(id) === 'p';
    const claimed = new Set();
    for (const { a, b, style } of next.links) {
      const A = nodes.get(a), B = nodes.get(b), own = style !== 'extra' && !claimed.has(b) && chain.get(b);
      if (own) claimed.add(b);
      const wob = rnd(a * 7 + b) * 6, amp = style === 'extra' ? .5 : .22;
      const devT = deviation(t => { const u = 1 - t, c = [.75, .4, .75]; for (const [i, k] of ['x', 'y', 'z'].entries()) tmp[k] = u * u * A.tree[k] + 2 * u * t * (B.tree[k] * c[i] + A.tree[k] * (1 - c[i])) + t * t * B.tree[k]; const s = Math.sin(t * Math.PI); tmp.x += s * amp * Math.sin(t * 7 + wob); tmp.z += s * amp * Math.cos(t * 6 + wob); return tmp; });
      const depth = Math.abs((A.tree.y + B.tree.y) / 2);
      fresh.push({ ends: [own ? own.prev : A, A, B], devH: own ? helixRun(own.y0, own.y1, own.s) : flat, devT, rH: own ? .075 : 0, rT: style === 'extra' ? .012 : Math.max(.03, .1 - depth * .006), flow: newer(b) ? 1 : -1, main: style !== 'extra', ca: own ? own.prev : A, cb: B });
    }
    for (const t of tails) { const v = helixNode(t.y1, t.s), role = t.y1 > 0 ? 'p' : next.strands[t.s]; v.color = color[role].clone(); v.goal = color[role]; fresh.push({ ends: [t.last, t.last, v], devH: helixRun(t.y0, t.y1, t.s), devT: flat, rH: .075, rT: 0, flow: t.y1 > 0 ? 1 : -1, main: true, ca: t.last, cb: v }); }
    for (let y = Math.ceil(-next.beneath * 2.2) / 2.2; y <= next.above - .1; y += 1 / 2.2) {
      if (Math.abs(y) < .8) continue;
      const a = helixNode(y, 0), b = helixNode(y, 1);
      for (const [n, s] of [[a, 0], [b, 1]]) { const role = y > 0 ? 'p' : next.strands[s]; n.color = color[role].clone(); n.goal = color[role]; }
      fresh.push({ ends: [a, a, b], devH: flat, devT: flat, rH: .016, rT: 0, flow: rnd(y) > .5 ? 1 : -1, main: false, rung: true, ca: a, cb: b, seed: rnd(y + 3) });
    }
    for (const l of fresh) { l.life = 0; l.dying = false; }
    links = [...fresh, ...links].slice(0, ROWS);
    ghosts = gone.filter(n => n.life > .02);
    let k = 0;
    links.forEach((l, row) => { const layers = l.main ? FIBRES : 1; for (let j = 0; j < layers; j++) which.setXY(k++, row, j); });
    which.needsUpdate = true; cableGeo.instanceCount = k;
    const lit = links.flatMap((l, row) => l.main && !l.dying ? [row] : []);
    for (let i = 0; i < SPARKS; i++) sparkAt.setX(i, lit[i % lit.length] ?? 0);
    sparkAt.needsUpdate = true;
    const under = { p: 0, r: 0, e: 0, w: 0 };
    for (const id of next.ids) if (!newer(id)) under[next.role.get(id)]++;
    U.uUnder.goal = color[Object.keys(under).sort((a, b) => under[b] - under[a])[0]];
    here = graph.nodes[next.focus]; travel(fromId === null);
    const ys = next.ids.map(id => next.tree.get(id)[1]);
    span = { helix: [-next.beneath, next.above], tree: [Math.min(...ys), Math.max(...ys)] };
    groundGoal = Math.min(span.helix[0], span.tree[0]) - 3.4; if (fromId === null) U.uGround.value = groundGoal;
    age = calm ? 9 : 0; hover = null;
    if (calm) { for (const n of nodes.values()) n.life = 1; ghosts = []; }
    frameShot(fromId === null ? 'cut' : 'fly');
  }
  let ghosts = [], here = null, worlds = false;
  function travel(cut) { const name = worlds ? placeOf(here) : 'clouds'; places.go(name, WORLDS[name] ?? spaceOf(here), cut); }

  function goalShot() {
    // Leave room under a genre with no roots, or the title would cover its orb.
    const m = morphGoal, lo = Math.min(-4.6, lerp(span.tree[0], span.helix[0], m) - .7), hi = Math.max(1.6, lerp(span.tree[1], span.helix[1], m) + .7);
    const w = canvas.clientWidth, h = canvas.clientHeight, freeH = Math.max(.35, 1 - (pad.top + pad.bottom) / h), freeW = Math.max(.3, 1 - (pad.left + pad.right) / w), half = Math.tan(camera.fov * Math.PI / 360);
    return { target: new THREE.Vector3(0, (lo + hi) / 2, 0), dist: Math.max((hi - lo) / 2 / half / freeH, 4.6 / half / (w / h) / freeW) * lerp(1.04, .92, m) + 1 };
  }
  function frameShot(kind) {
    hands?.reset();
    const g = goalShot(), dir = camera.position.clone().sub(controls.target).normalize();
    if (kind === 'cut' || calm) {
      camera.position.copy(g.target).addScaledVector(new THREE.Vector3(.35, .06, 1).normalize(), g.dist); controls.target.copy(g.target); fly = null; return;
    }
    fly = { t: 0, time: kind === 'intro' ? 3.6 : kind === 'morph' ? 2.4 : small?.matches ? 2.3 : 3.2, target: controls.target.clone(), dist: camera.position.distanceTo(controls.target), dir, yaw: 0, tilt: 0, level: free?.() ? Math.sign(dir.y) * Math.min(.95, Math.abs(dir.y)) : .07, goal: g, dip: kind === 'fly' ? .62 : 0, spin: kind === 'intro' ? 1.5 : kind === 'fly' ? .9 : .5, rise: kind === 'fly' ? .5 : 1 };
  }
  function intro() {
    if (calm) return;
    controls.target.set(0, -1, 0); camera.position.set(5.5, -3.2, 6.5); frameShot('intro');
  }
  const pulse = (kind, power = 1) => { if (kind === 'kick') { U.uKick.value = Math.max(U.uKick.value, power); const b = U.uBeats.value; b.set(calm ? 9 : (1 - power) * .6, b.x, b.y, b.z); } if (kind === 'snare') U.uSnare.value = Math.max(U.uSnare.value, power); };

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight, dpr = Math.min(devicePixelRatio || 1, (phone ? [2, 1.75, 1.5, 1.3] : [canvas.clientWidth < 761 ? 2 : 1.5, 1, .75, .6])[quality]);
    if (!w || !h) return;
    renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); composer.setPixelRatio(dpr); composer.setSize(w, h);
    if (phone) { bloom.setSize(w * dpr * .6, h * dpr * .6); heaven.setSize(Math.round(w * dpr * .5), Math.round(h * dpr * .5)); U.uLeast.value = 1.5 * dpr; }
    camera.aspect = w / h; camera.setViewOffset(w, h, (pad.right - pad.left) / 2, (pad.bottom - pad.top) / 2, w, h); camera.updateProjectionMatrix();
    stage?.resize(w, h, dpr, pad);
    U.uScale.value = h * dpr / (2 * Math.tan(camera.fov * Math.PI / 360));
  }

  const apply = () => { weather.geometry.instanceCount = (phone ? [64, 54, 44, 32] : [PUFFS, PUFFS, 60, 40])[quality]; grade.enabled = quality < 3; resize(); };
  let prev = performance.now(), screen = [];
  function frame(now) {
    requestAnimationFrame(frame);
    const raw = now - prev, dt = clamp(raw, 0, 60) / 1000; prev = now;
    if ((!view && !stage) || paused || resting || document.hidden) return;
    // Drop resolution, then effects, if this machine cannot keep up.
    if (raw < 400) {
      slow = lerp(slow, raw, .03); smooth = slow < 19 ? smooth + raw : 0;
      if (trial && (trial.wait -= raw) < 0) {
        // If lighter graphics did not speed anything up, the browser is limiting the frame rate, not this machine.
        if (slow > trial.before * .9) { quality = trial.from; capped = true; apply(); }
        trial = null;
      }
      if (slow < 20) capped = false;
      const worse = slow > 27 && quality < 3 && age > 2.5 && !trial && !capped, better = smooth > 8000 && quality > 0 && retries > 0;
      if (worse || better) {
        if (worse) trial = { before: slow, from: quality, wait: 2500 };
        quality += worse ? 1 : -1; if (better) retries--; // a passing hiccup should not leave the picture soft for good
        smooth = 0; apply();
      }
    }
    const time = U.uTime.value += calm ? 0 : dt; grade.uniforms.uTime.value = time; grade.uniforms.uKick.value = U.uKick.value;
    age += dt; const own = hands?.step(dt); for (const c of [controls, stage?.hands.controls]) if (c) { c.spinning ??= c.autoRotateSpeed; c.autoRotateSpeed = own ? 0 : c.spinning; }
    if (stage) { stage.frame(dt); composer.render(dt); return; }
    // With nothing playing the clouds all but stop; a beat gives them speed, and its loud moments a push.
    const follow = (from, to, up, down) => from + (to - from) * (1 - Math.exp(-dt * (to > from ? up : down)));
    live = follow(live, music.on ? 1 : 0, 3, 1.2); U.uBass.value = follow(U.uBass.value, music.bass, 14, 3.5);
    const tone = U.uTone.value; tone.set(follow(tone.x, music.at, 9, 9), follow(tone.y, music.tone, 12, 2.6));
    if (!calm) U.uFlow.value += dt * (.1 + live * .8 + U.uKick.value * live * 2.5 + U.uBass.value * 1.6);
    U.uKick.value *= Math.exp(-dt * 6); U.uSnare.value *= Math.exp(-dt * 7); U.uHat.value *= Math.exp(-dt * 11);
    morph = calm ? morphGoal : morph + clamp(morphGoal - morph, -dt / 2.2, dt / 2.2);
    places.step(calm ? 9 : dt); const air = places.sky;
    U.uTop.value.copy(air.top); U.uLow.value.copy(air.low); U.uHaze.value.copy(air.haze); U.uMoonTint.value.copy(air.moon); U.uAurora.value = air.aurora; U.uShafts.value = air.shafts; U.uLit.value.copy(air.lit);
    U.uSize.value = air.size; U.uBands.value = air.bands; U.uRing.value = air.ring; U.uMoons.value = air.moons; U.uTilt.value = air.tilt; U.uSeed.value = air.seed; U.uLoft.value = air.loft;
    U.uAmount.value = air.clouds; weather.visible = air.clouds > .01; U.uFogColor.value.copy(air.top).lerp(air.haze, .3);
    U.uGround.value = lerp(U.uGround.value, groundGoal, 1 - Math.exp(-dt * 1.6));
    U.uEnv.value.copy(envFrom).multiplyScalar(1 - ease(clamp(age / 3))); const b = U.uBeats.value; b.addScalar(dt);
    if (U.uUnder.goal) U.uUnder.value.lerp(U.uUnder.goal, 1 - Math.exp(-dt * 1.5));

    const m = ease(morph), swirl = morph * (1 - morph) * 5, move = ease(clamp(age / 2.2)), sway = calm ? 0 : .07;
    const step = n => {
      const s = n.seed * 40;
      if (n.dying) { n.life = Math.max(0, n.life - dt * 2.2); n.cur.copy(n.from); }
      else {
        const reach = Math.abs(lerp(n.tree.y, n.helix.y, m)); n.life = Math.max(n.life, out(clamp((age - .25 - reach * .1) / 1.1)));
        n.cur.lerpVectors(n.tree, n.helix, m); if (swirl) n.cur.applyAxisAngle(UP, swirl * Math.sin(n.cur.y * .35));
        n.cur.lerpVectors(n.from, n.cur, move);
        if (n !== focusNode && !n.virtual) { n.cur.x += Math.sin(time * .6 + s) * sway; n.cur.y += Math.sin(time * .47 + s * 2) * sway; n.cur.z += Math.cos(time * .52 + s) * sway; }
        // A genre being dragged follows the pointer; let go, it swings back home.
        if (held && n.id === held.id && !n.virtual) { camera.getWorldDirection(ray); const deep = tmp.copy(n.cur).sub(camera.position).dot(ray); tmp.set(held.x / canvas.clientWidth * 2 - 1, 1 - held.y / canvas.clientHeight * 2, .5).unproject(camera).sub(camera.position); tmp.multiplyScalar(deep / tmp.dot(ray)).add(camera.position).sub(n.cur); n.off.lerp(tmp, 1 - Math.exp(-dt * 22)); }
        else n.off.multiplyScalar(Math.exp(-dt * 7));
        n.cur.add(n.off);
      }
      n.color.lerp(n.goal, 1 - Math.exp(-dt * 3)); n.hover = lerp(n.hover, n.id === hover && !n.virtual ? 1 : 0, 1 - Math.exp(-dt * 7));
    };
    for (const n of nodes.values()) step(n);
    ghosts = ghosts.filter(n => { step(n); return n.life > 0; });
    const gone = new Set();
    for (const l of links) for (const e of l.ends) if ((e.virtual || (e.dying && !ghosts.includes(e))) && !gone.has(e)) { gone.add(e); step(e); }

    /* write curves */
    const C = curve.image.data, D = meta.image.data;
    links.forEach((l, row) => {
      l.life = l.dying ? Math.max(0, l.life - dt * 3) : Math.min(1, out(clamp((age - .1 - Math.abs(l.ends[2].cur.y) * .1) / 1.4)));
      if (calm && !l.dying) l.life = 1;
      const [h0, t0, end] = l.ends; S.lerpVectors(t0.cur, h0.cur, m); E.copy(end.cur);
      const grown = l.dying ? 1 : l.life;
      for (let i = 0; i < SAMPLES; i++) {
        const t = i / (SAMPLES - 1) * grown, k = (row * SAMPLES + i) * 4, f = t * (SAMPLES - 1), j = Math.min(SAMPLES - 2, Math.floor(f)), r = f - j;
        for (let c = 0; c < 3; c++) {
          const a = lerp(l.devT[j * 3 + c], l.devT[j * 3 + 3 + c], r), b = lerp(l.devH[j * 3 + c], l.devH[j * 3 + 3 + c], r);
          C[k + c] = lerp(S.getComponent(c), E.getComponent(c), t) + lerp(a, b, m) * move;
        }
      }
      const q = row * 8, big = lerp(l.rT, l.rH, m) * (l.dying ? l.life : 1);
      l.ca.color.toArray(D, q); D[q + 3] = big; l.cb.color.toArray(D, q + 4); D[q + 7] = l.flow;
    });
    curve.needsUpdate = meta.needsUpdate = true;

    /* place node parts */
    for (const i of all) i.count = 0;
    let w = 0; const wp = wires.attributes.position.array, wc = wires.attributes.color.array;
    const wire = (a, b, c, power) => { if (w + 2 > WIRES) return; a.toArray(wp, w * 3); b.toArray(wp, w * 3 + 3); for (let i = 0; i < 2; i++) { const p = power * (i ? .45 : 1); wc.set([c.r * p, c.g * p, c.b * p], (w + i) * 3); } w += 2; };
    const kick = U.uKick.value, spin = time * .16;
    for (const n of [...nodes.values(), ...ghosts]) {
      if (n.life <= 0) continue;
      const size = n.size * n.life * (1 + n.hover * .3), isFocus = n === focusNode;
      if (!isFocus) {
        Q.setFromEuler(eu.set(spin * (.5 + n.seed) + n.seed * 9, spin * (1.4 - n.seed) + n.seed * 5, 0));
        place(shell[n.role], M.compose(n.cur, Q, Z.setScalar(size)), n.color, n.seed, n.hover);
        place(cores, M.compose(n.cur, Q, Z.setScalar(size * (.52 + kick * .08))), n.color, n.seed, n.hover);
        if (n.sats.length > 4 || n.hover > .05) { Q.setFromEuler(eu.set(1.2 + n.seed * 1.1, time * .1 + n.seed * 7, n.seed)); place(rings, M.compose(n.cur, Q, Z.setScalar(size * (2 + n.hover * .5))), n.color, n.seed); }
      } else [[1.42, .32, .1], [1.75, -.5, -.07], [2.35, .12, .05]].forEach(([r, tilt, v], i) => { Q.setFromEuler(eu.set(Math.PI / 2 + tilt + Math.sin(time * .12 + i) * .1, 0, time * v)); place(rings, M.compose(n.cur, Q, Z.setScalar(size * r * (1 + kick * .05))), n.color, .2 + i * .31); });
      let before = null;
      n.sats.forEach((s, i) => {
        const a = s.a + time * s.speed, r = s.r * n.life * (1 + n.hover * .25 + kick * .12) * (isFocus ? .8 : 1);
        s.at.copy(n.cur).addScaledVector(s.side, Math.cos(a) * r).addScaledVector(s.fore, Math.sin(a) * r).addScaledVector(s.axis, s.tilt * r * .6);
        Q.setFromEuler(eu.set(time * .6 + i, time * .4 + i * 2, 0));
        place(bits[n.role], M.compose(s.at, Q, Z.setScalar(s.size * n.life * (isFocus ? .6 : 1))), n.color, n.seed + i, 0);
        wire(n.cur, s.at, n.color, (.3 + n.hover * .5 + kick * .3) * n.life);
        if (before && i % 3) wire(before, s.at, n.color, .16 * n.life);
        before = s.at;
      });
    }
    // Each helix rung carries a small floating piece at its middle.
    if (m > .01) for (const l of links) if (l.rung && l.life > 0) {
      const [a, , b] = l.ends, t = .5 + .22 * Math.sin(time * .5 + l.seed * 12); tmp.lerpVectors(a.cur, b.cur, t);
      Q.setFromEuler(eu.set(time * .5 + l.seed * 6, time * .7, 0)); place(bits[l.seed > .5 ? 'p' : 'e'], M.compose(tmp, Q, Z.setScalar(.055 * m * l.life)), t > .5 ? b.color : a.color, l.seed);
    }
    all.forEach(flush); wires.setDrawRange(0, w); wires.attributes.position.needsUpdate = wires.attributes.color.needsUpdate = true;
    heart.scale.setScalar(Math.max(.001, focusNode.size * focusNode.life * (1 + kick * .06))); heart.position.copy(focusNode.cur); heart.rotation.y = time * .05;

    /* camera */
    if (fly) {
      fly.t = Math.min(1, fly.t + dt / fly.time); const t = ease(fly.t), g = fly.goal;
      controls.target.lerpVectors(fly.target, g.target, t);
      const d = lerp(fly.dist, g.dist, t) * (1 - fly.dip * Math.sin(t * Math.PI) ** 2), dir = fly.dir.clone(); dir.y = lerp(dir.y, fly.level, t); lean(dir.normalize().applyAxisAngle(UP, fly.spin * t), fly.yaw, fly.tilt);
      camera.position.copy(controls.target).addScaledVector(dir, d); camera.lookAt(controls.target);
      if (fly.t >= 1) fly = null;
    } else controls.update(dt);
    const far = camera.position.distanceTo(controls.target); U.uFog.value.set(far * .85, far * 1.75);
    camera.getWorldDirection(tmp); tmp.y = 0; tmp.normalize(); tmp.applyAxisAngle(UP, -.17); tmp.y = .16; tmp.normalize(); U.uMoon.value.lerp(tmp, 1 - Math.exp(-dt * 1.1)).normalize(); if (age < .05) U.uMoon.value.copy(tmp);
    if (phone) { camera.updateMatrixWorld(); renderer.setRenderTarget(heaven); renderer.render(backdrop, camera); renderer.setRenderTarget(null); }
    composer.render(dt);

    const W = canvas.clientWidth, H = canvas.clientHeight;
    screen = [...nodes.values()].map(n => { tmp.copy(n.cur).project(camera); const depth = camera.position.distanceTo(n.cur); return { id: n.id, x: (tmp.x + 1) / 2 * W, y: (1 - tmp.y) / 2 * H, r: n.size * U.uScale.value / renderer.getPixelRatio() / depth, depth, life: n.life, seen: tmp.z < 1, focus: n === focusNode, near: clamp(1.4 - (depth - far) / 9) }; });
    onFrame(screen, { kick, snare: U.uSnare.value, moving: !!fly || age < 2.5, dt });
  }

  const skip = () => { if (fly) fly = null; };
  controls.addEventListener('start', skip);
  new ResizeObserver(resize).observe(canvas);
  // Scrolled down to the reading, there is no map to draw.
  new IntersectionObserver(([e]) => { paused = !e.isIntersecting; }).observe(canvas);
  if (names) {
    controls.touches = { ONE: -1, TWO: -1 };
    hands = fingers(canvas, names, { small, free, changed: onZoom, busy: () => !!held, view: () => { if (stage) return { ...stage.hands, home: stage.hands.home(), flying: stage.hands.flying(), pad, room: .6 }; if (!view) return null; return { camera, controls, home: goalShot(), flying: !!fly, stop: skip, steer: (yaw, tilt) => { fly.yaw += yaw; fly.tilt += tilt; }, slides: true, pad }; } });
  }
  resize(); requestAnimationFrame(frame);
  return {
    show, intro, pulse,
    setView: (name, instant) => { morphGoal = name === 'tree' ? 0 : 1; if (instant) morph = morphGoal; else { frameShot('morph'); if (fly && small?.matches) { fly.time = 1.6; fly.spin = 0; } } },
    setWorlds: on => { worlds = on; if (here) travel(calm); },
    /** One step of the beat that is playing, or null when it stops. bass and tone are 0 to 1, at is how high the tune is. */
    hear: step => {
      if (calm) return;
      if (!step) { Object.assign(music, { on: false, bass: 0, tone: 0 }); return; }
      music.on = true; music.bass = step.bass; music.tone = step.tone; if (step.tone) music.at = step.at;
      U.uHat.value = Math.max(U.uHat.value, step.hat);
      if (step.snare) { const a = Math.random() * Math.PI * 2, r = 3 + Math.random() * 7; U.uBolt.value.set(Math.cos(a) * r, Math.sin(a) * r); }
    },
    setSpin: on => { controls.autoRotate = on; },
    setHover: id => { hover = id; },
    /** Shows another scene in place of the genres, sharing this renderer, so only one is ever using the graphics card. */
    rest: on => { resting = on; },
    setStage: s => { if (stage === s) return; stage?.active(false); stage = s; slow = 16; trial = null; /* loading a stage says nothing about how fast it runs */ pass.scene = s ? s.scene : scene; pass.camera = s ? s.camera : camera; controls.enabled = !s; s?.active(true); hands?.reset(); resize(); },
    cloud: U.uMap.value, renderer,
    lock: on => { controls.enabled = !on && !stage; },
    /** Drags a genre to a point on the screen, or lets go of it with null. The scene holds still meanwhile. */
    hold: (id, x, y) => { held = id === null ? null : { id, x, y }; controls.autoRotate = !held && !calm; if (held) fly = null; },
    under: (x, y, not) => screen.filter(s => s.seen && s.id !== not).map(s => ({ id: s.id, d: Math.hypot(s.x - x, s.y - y) - s.r })).filter(s => s.d < 26).sort((a, b) => a.d - b.d)[0]?.id ?? null,
    setPad: p => { pad = { ...pad, ...p }; resize(); },
    /** Back out from wherever two fingers have zoomed to. */
    /** Back to the whole thing, the right way up. */
    zoomOut: () => { if (stage) return hands?.rest(); frameShot('morph'); if (fly) { fly.time = 1.3; fly.level = .07; fly.dir.y = 0; if (fly.dir.lengthSq() < 1e-4) fly.dir.set(0, 0, 1); fly.dir.y = .06 * fly.dir.length(); fly.dir.normalize(); } },
    swiped: e => e.pointerType === 'touch' && !!hands?.moved(),
    // On a phone the angle is kept, and a finger works straight away.
    reframe: () => { if (!small?.matches || !hands) return frameShot('morph'); if (stage) return; if (fly) fly.goal = goalShot(); else hands.rest(); },
    /** For opening and closing the map: how it was left, and going back to that. */
    pose: () => hands?.pose() ?? null, back: p => hands?.back(p), rested: () => hands?.rest(),
    pick: (x, y) => screen.filter(s => s.seen && Math.hypot(s.x - x, s.y - y) < Math.max(16, s.r * 1.8)).sort((a, b) => a.depth - b.depth)[0]?.id ?? null,
    /** The genre nearest a tap that missed. */
    near: (x, y) => screen.filter(s => s.seen && s.life > .5).map(s => ({ id: s.id, d: Math.hypot(s.x - x, s.y - y) - s.r })).filter(s => s.d < 24).sort((a, b) => a.d - b.d)[0]?.id ?? null,
    stats: () => ({ quality, ms: +slow.toFixed(1), draws: renderer.info.render.calls, gpu: renderer.getContext().getParameter(renderer.getContext().getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL ?? 7937) }),
  };
}
