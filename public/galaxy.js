// Draws the artist galaxy with the renderer the genre map already has. It is told what to light up and reports what is where.
import * as THREE from './vendor/three.js';
import { OrbitControls } from './vendor/three.js';
import { RADIUS, era } from './sky.js';
import { deepSpace } from './deepspace.js';
import { createSpine } from './spine.js';
import { lean } from './touch.js';

const UP = new THREE.Vector3(0, 1, 0), lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = t => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2, rnd = s => { const x = Math.sin(s * 91.7 + 47.3) * 24634.6345; return x - Math.floor(x); };
const STEPS = 44, BOLTS = 220, NOW = 9999; // a year after every artist: nothing is hidden

const star = {
  vertexShader: /* glsl */`
  attribute vec3 aColor; attribute float aSize, aLit, aSeed, aCrown; attribute vec2 aWhen; uniform float uTime, uScale, uDim, uYear, uCrowd, uBeat[14], uNear[14]; varying vec3 vC; varying float vA, vBig, vCrown;
  // Like real stars, the old ones burn red and the young ones blue.
  vec3 heat(float y){ return y < 1. ? vec3(.62, .6, .7) : mix(mix(mix(vec3(1., .16, .07), vec3(1., .55, .16), smoothstep(1930., 1970., y)), vec3(1., .9, .7), smoothstep(1970., 1989., y)), vec3(.16, .46, 1.), smoothstep(1991., 2010., y)); }
  void main(){
    // While time runs, a star is dark until its artist comes up, then flares and settles.
    float past = uYear - aWhen.x, on = uYear > 3000. ? 1. : step(1., aWhen.x) * smoothstep(-.4, .1, past), flare = uYear > 3000. ? 0. : on * exp(-max(past, 0.) * .55), beat = uBeat[int(aWhen.y)];
    vec4 v = viewMatrix * vec4(position, 1.); float far = max(.5, -v.z), lit = max(aLit, 1. - uDim), px = uScale * aSize * (.085 + .06 * aLit) * (1. + flare * 1.8 + beat * .3) / far;
    vBig = smoothstep(9., 26., px); vCrown = aCrown * smoothstep(12., 30., px); gl_PointSize = clamp(px, 2.6, 150.);
    vA = on * mix(uCrowd, 1., smoothstep(1.5, 9., px)) * uNear[int(aWhen.y)] * (1. + flare * 1.5) * lit * min(1.25, px / 2.4 + .55) * (.82 + .18 * sin(uTime * (.4 + aSeed) + aSeed * 60.)) * smoothstep(.6, 2.5, far); vC = mix(mix(aColor, heat(aWhen.x), .94), vec3(1.), min(.6, .1 * aLit + flare * .4)); gl_Position = projectionMatrix * v;
  }`,
  fragmentShader: /* glsl */`
  varying vec3 vC; varying float vA, vBig, vCrown;
  void main(){
    vec2 q = (gl_PointCoord - .5) * 2.; float d = length(q), core = smoothstep(.34, .1, d), glow = exp(-d * d * 7.) * .55;
    // Big stars grow the four thin rays a camera lens would give them.
    float ray = (exp(-abs(q.x) * 34.) * exp(-abs(q.y) * 3.4) + exp(-abs(q.y) * 34.) * exp(-abs(q.x) * 3.4)) * vBig * .7;
    // The most influential artists wear a ring and four more rays, so they can be told apart from any star that is merely bright.
    vec2 k = vec2(q.x + q.y, q.x - q.y) * .7071; ray += vCrown * ((exp(-abs(k.x) * 30.) * exp(-abs(k.y) * 5.) + exp(-abs(k.y) * 30.) * exp(-abs(k.x) * 5.)) * .8 + smoothstep(.035, .0, abs(d - .56)) * .55);
    gl_FragColor = vec4(mix(vC, vec3(1.), core * core * .3) * (core + glow + ray) * vA * smoothstep(1., .8, d), 1.);
  }`,
};
const nebula = {
  vertexShader: /* glsl */`
  attribute vec4 aPuff; attribute vec3 aColor; attribute vec3 aKind; uniform float uTime, uGrown[14], uBeat[14], uNear[14]; varying vec2 vU; varying vec3 vC; varying float vA;
  void main(){
    vec4 v = viewMatrix * vec4(aPuff.xyz, 1.); float a = aKind.x * 6.283 + uTime * .006 * (aKind.x - .5); vec2 q = mat2(cos(a), -sin(a), sin(a), cos(a)) * position.xy;
    vU = (position.xy + .5) * .5 + vec2(step(.5, fract(aKind.x * 2.)), step(.5, aKind.x)) * .5; v.xy += q * aPuff.w; vC = aColor; int k = int(aKind.z); vA = aKind.y * smoothstep(3., 13., -v.z) * uGrown[k] * uNear[k] * (1. + uBeat[k] * .7); gl_Position = vA < .002 ? vec4(2., 2., 2., 1.) : projectionMatrix * v; // unseen gas costs nothing
  }`,
  fragmentShader: /* glsl */`uniform sampler2D uMap; uniform float uDim; varying vec2 vU; varying vec3 vC; varying float vA; void main(){ float d = texture2D(uMap, vU).r; gl_FragColor = vec4(vC * d * d * vA * (1. - uDim * .72), 1.); }`,
};
const web = {
  vertexShader: /* glsl */`attribute vec3 aColor, aAlong; uniform float uYear; varying vec3 vC; varying vec2 vAlong; void main(){ vC = aColor * step(aAlong.z, uYear); vAlong = aAlong.xy; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`,
  fragmentShader: /* glsl */`uniform float uDim, uTime; varying vec3 vC; varying vec2 vAlong;
  // Now and then a spark runs along a link, from the influence to the influenced.
  void main(){ float d = fract(uTime * .07 + vAlong.y) * 16. - vAlong.x, run = d > 0. ? exp(-d * 16.) : exp(d * 120.); gl_FragColor = vec4((vC * .02 + mix(vC, vec3(1.), .45) * run * .95) * (1. - uDim), 1.); }`,
};
const bolt = {
  vertexShader: /* glsl */`
  attribute vec3 aA, aB, aCa, aCb; attribute vec3 aWhen; uniform float uAge, uTime, uThick; varying vec3 vC; varying float vS, vT, vHead, vHot;
  float h(float n){ return fract(sin(n) * 43758.5453) - .5; }
  vec3 path(float t, float wild){
    vec3 d = aB - aA; float len = length(d); vec3 side = normalize(cross(d, vec3(0., 1., .01))), up = normalize(cross(side, d)); if (up.y < 0.) up = -up;
    float e = sin(t * 3.14159), k = floor(t * 22.), f = fract(t * 22.), beat = floor(uTime * 16.);
    float jx = mix(h(k + aWhen.y * 91. + beat * 7.), h(k + 1. + aWhen.y * 91. + beat * 7.), f), jy = mix(h(k * 3.1 + aWhen.y * 53. + beat * 5.), h(k * 3.1 + 3.1 + aWhen.y * 53. + beat * 5.), f);
    return aA + d * t + up * e * len * .13 + (side * jx + up * jy) * e * wild * min(3., .3 + len * .16);
  }
  void main(){
    float age = uAge - aWhen.x, head = clamp(age / .5, 0., 1.), t = position.x * head; vHot = exp(-max(age, 0.) * 2.2); float wild = .10 + vHot * 1.1;
    vec4 p = viewMatrix * vec4(path(t, wild), 1.), q = viewMatrix * vec4(path(min(1., t + .012), wild), 1.); vec2 dir = normalize(q.xy - p.xy + vec2(1e-5, 0.));
    p.xy += vec2(-dir.y, dir.x) * position.y * uThick * (-p.z) * (1. + vHot * 1.6) * step(0., age); vS = position.y; vT = position.x; vHead = head; vC = mix(aCa, aCb, t); gl_Position = projectionMatrix * p;
  }`,
  fragmentShader: /* glsl */`
  uniform float uTime; varying vec3 vC; varying float vS, vT, vHead, vHot;
  void main(){ float d = abs(vS), line = smoothstep(.34, .0, d), glow = exp(-d * d * 5.) * .35 * smoothstep(1., .7, d), run = exp(-abs(fract(vT - uTime * .22) - .5) * 14.) * (1. - vHot); gl_FragColor = vec4((mix(vC, vec3(1.), .1 + vHot * .45) * line + vC * glow) * (.5 + vHot * .75 + run * .9), 1.); }`,
};
// A song as a small world. Its star lights one side of it.
const world = {
  vertexShader: /* glsl */`attribute vec3 aColor; attribute vec2 aSize; uniform float uScale, uShow; uniform vec3 uStar; varying vec3 vC, vL; varying float vOn;
  void main(){ vec4 v = viewMatrix * vec4(position, 1.); vL = normalize((viewMatrix * vec4(uStar, 1.)).xyz - v.xyz); vC = aColor; vOn = aSize.y; gl_PointSize = clamp(uScale * aSize.x * 2.6 / max(.5, -v.z), 11., 90.) * (1. + aSize.y * .45) * uShow; gl_Position = projectionMatrix * v; }`,
  fragmentShader: /* glsl */`uniform float uShow; varying vec3 vC, vL; varying float vOn;
  void main(){ vec2 q = (gl_PointCoord - .5) * 2.6; float r = length(q), z = sqrt(max(0., 1. - r * r)); vec3 n = vec3(q.x, -q.y, z); float day = smoothstep(-.25, .9, dot(n, vL)), band = .5 + .5 * sin(q.y * 9. + q.x * 1.5 + vC.r * 20.);
    vec3 c = vC * (.26 + day * (.95 + .25 * band)) + vec3(1.) * pow(max(0., dot(n, normalize(vL + vec3(0., 0., 1.)))), 22.) * .5 + vC * (1. - z) * .5 * day; float ball = smoothstep(1., .93, r), halo = exp(-max(0., r - .95) * 9.) * (.22 + vOn * .8);
    gl_FragColor = vec4(mix(vC, c + vOn * vC * .5, ball), max(ball, halo * smoothstep(1.3, 1., r)) * uShow); }`,
};
export function createGalaxy(canvas, sky, { map, renderer, calm, small, onFrame }) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(42, 1, .1, 400), controls = new OrbitControls(camera, canvas);
  Object.assign(controls, { enableDamping: true, dampingFactor: .06, enablePan: false, minDistance: 2.5, maxDistance: small ? 175 : 150, zoomToCursor: true, maxTargetRadius: RADIUS, autoRotate: !calm, autoRotateSpeed: .18, rotateSpeed: .55, enabled: false, touches: { ONE: -1, TWO: -1 } });
  const U = { uTime: { value: 0 }, uScale: { value: 900 }, uDim: { value: 0 }, uAge: { value: 99 }, uThick: { value: .004 }, uCrowd: { value: small ? .42 : 1 }, // on a small screen the faint stars sit on top of each other
     uYear: { value: NOW }, uGrown: { value: sky.regions.map(() => 1) }, uNear: { value: sky.regions.map(() => 1) }, uBeat: { value: sky.regions.map(() => 0) }, uMap: { value: map } };
  const add = { blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, transparent: true }, material = (src, extra) => new THREE.ShaderMaterial({ ...src, uniforms: U, ...extra });
  const put = (thing, order) => { thing.frustumCulled = false; thing.renderOrder = order; scene.add(thing); return thing; }, attr = (list, n) => new THREE.Float32BufferAttribute(list, n), each = (list, n) => new THREE.InstancedBufferAttribute(new Float32Array(list), n);
  const tint = sky.regions.map(r => new THREE.Color(r.color));
  // Neighbours in the same region differ a little, so none of them is one flat colour.
  const shade = (region, seed) => tint[region].clone().offsetHSL((rnd(seed) - .5) * .09, 0, (rnd(seed + 3) - .5) * .12);

  const space = deepSpace({ renderer, scene, U, add, rnd, small });

  /* clouds of gas: every region is a cluster of smaller clouds, one for each of its big genres, with dark space around it */
  const hues = new Map(sky.regions.flatMap(r => r.genres.filter(n => sky.genres[n].head === n).map((n, k) => [n, tint[r.i].clone().offsetHSL(k ? (k % 2 ? 1 : -1) * (.01 + .0045 * k) : 0, 0, k ? (rnd(n) - .5) * .12 : .04)])));
  const puffs = [], tones = [], kinds = [];
  let part = 0; const puff = (x, y, z, size, c, power, seed) => { puffs.push(x, y, z, size); tones.push(c.r, c.g, c.b); kinds.push(rnd(seed), power, part); };
  // Pale colours add up to white much faster than strong ones.
  const dull = k => { const c = tint[k]; return 1.25 - .75 * Math.min(c.r, c.g, c.b) ** .5; };
  for (const g of sky.regions) {
    part = g.i; const [x, y, z] = g.at, s0 = g.i * 200, heads = g.genres.filter(n => sky.genres[n].head === n);
    puff(x, y, z, g.r * 2.2, shade(g.i, s0), .05 * dull(g.i), s0 + 190); puff(x, y, z, g.r * 1.3, shade(g.i, s0 + 1), .05 * dull(g.i), s0 + 191);
    // Every big genre has a cloud of its own: a bent streak of gas with its own shade, length and lean, and a wisp back to the middle.
    heads.forEach((h, k) => {
      const at = sky.genres[h].at, big = Math.sqrt(sky.genres[h].members.size), s1 = s0 * 3 + k * 17, c = hues.get(h), lean = [rnd(s1) - .5, rnd(s1 + 1) - .5, rnd(s1 + 2) - .5], bend = [rnd(s1 + 3) - .5, rnd(s1 + 4) - .5, rnd(s1 + 5) - .5], long = g.r * (.3 + .035 * big), n = small ? 5 : 7;
      for (let i = 0; i < n; i++) { const t = i / (n - 1) * 2 - 1, wild = g.r * .1, p = [0, 1, 2].map(a => at[a] + lean[a] * t * long * 1.5 + bend[a] * (t * t - .4) * long * 1.3 + (rnd(s1 + i * 3 + a + 6) - .5) * wild); puff(...p, g.r * (.24 + .28 * rnd(s1 + i + 40)) * (1.15 - .5 * t * t), c, .17 * (1.1 - .6 * Math.abs(t)) * dull(g.i), s1 + i + 60); }
      if (k) for (const t of [.3, .55]) puff(x + (at[0] - x) * t, y + (at[1] - y) * t, z + (at[2] - z) * t, g.r * .3, c, .06 * dull(g.i), s1 + t * 90);
    });
  }
  const plane = new THREE.PlaneGeometry(1, 1), gas = new THREE.InstancedBufferGeometry(); gas.index = plane.index; gas.setAttribute('position', plane.attributes.position);
  gas.setAttribute('aPuff', each(puffs, 4)); gas.setAttribute('aColor', each(tones, 3)); gas.setAttribute('aKind', each(kinds, 3)); put(new THREE.Mesh(gas, material(nebula, add)), 1);

  /* every known link, barely there */
  const born = sky.stars.map(s => Math.min(new Date().getFullYear(), era(s) ?? 0));
  const ends = [], inks = [], along = []; for (const l of sky.links) for (const i of [l.from, l.to]) { const s = sky.stars[i], c = tint[s.region]; ends.push(s.x, s.y, s.z); inks.push(c.r, c.g, c.b); along.push(i === l.to ? 1 : 0, rnd(l.from * 7.3 + l.to), born[l.from] && born[l.to] ? Math.max(born[l.from], born[l.to]) : NOW - 1); }
  const lines = new THREE.BufferGeometry(); lines.setAttribute('position', attr(ends, 3)); lines.setAttribute('aColor', attr(inks, 3)); lines.setAttribute('aAlong', attr(along, 3)); put(new THREE.LineSegments(lines, material(web, add)), 2);

  /* stars */
  const dots = new THREE.BufferGeometry(), lit = new Float32Array(sky.stars.length), colors = sky.stars.map(s => shade(s.region, s.genres[0]?.[0] ?? 0));
  dots.setAttribute('position', attr(sky.stars.flatMap(s => [s.x, s.y, s.z]), 3)); dots.setAttribute('aColor', attr(colors.flatMap(c => [c.r, c.g, c.b]), 3)); dots.setAttribute('aSize', attr(sky.stars.map(s => s.size), 1)); dots.setAttribute('aSeed', attr(sky.stars.map(s => rnd(s.i)), 1));
  dots.setAttribute('aWhen', attr(sky.stars.flatMap(s => [born[s.i], s.region]), 2)); const lights = new THREE.BufferAttribute(lit, 1); dots.setAttribute('aLit', lights); put(new THREE.Points(dots, material(star, add)), 4);

  const legend = new Set(sky.legends ?? []); dots.setAttribute('aCrown', attr(sky.stars.map(s => legend.has(s.i) ? 1 : 0), 1));

  /* songs, as planets around the artist on screen */
  const MOST = 12, planets = new THREE.BufferGeometry(), P = { uScale: U.uScale, uShow: { value: 0 }, uStar: { value: new THREE.Vector3() } }; for (const [k, n] of [['position', 3], ['aColor', 3], ['aSize', 2]]) planets.setAttribute(k, new THREE.BufferAttribute(new Float32Array(MOST * n), n));
  const balls = put(new THREE.Points(planets, new THREE.ShaderMaterial({ ...world, uniforms: P, transparent: true, depthWrite: false, depthTest: false })), 6), rings = put(new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: '#8fa4dd', opacity: 0, ...add })), 3); balls.visible = rings.visible = false;
  let orbit = null; const SIDES = 72;
  const spotOn = (o, a, k) => { const r = o.r * k, x = Math.cos(a) * r, z = Math.sin(a) * r; return [x, z * Math.sin(o.lean) + x * o.roll, z * Math.cos(o.lean)]; };
  function turn(dt) {
    if (!orbit) return; const c = [live.getX(orbit.star), live.getY(orbit.star), live.getZ(orbit.star)], far = camera.position.distanceTo(tmp2.set(...c)), k = clamp(far / 20, .8, 2); P.uStar.value.set(...c); P.uShow.value = calm ? 1 : lerp(P.uShow.value, 1, 1 - Math.exp(-dt * 3)); rings.material.opacity = P.uShow.value * .3; rings.position.set(...c); rings.scale.setScalar(k);
    orbit.list.forEach((o, n) => { if (!calm && n !== orbit.hover) o.a += dt * o.speed; const p = spotOn(o, o.a, k); o.at = p.map((v, x) => v + c[x]); planets.attributes.position.setXYZ(n, ...o.at); planets.attributes.aSize.setXY(n, o.size, lerp(planets.attributes.aSize.getY(n), n === orbit.on ? 1 : n === orbit.hover ? .6 : 0, calm ? 1 : 1 - Math.exp(-dt * 8))); });
    planets.attributes.position.needsUpdate = planets.attributes.aSize.needsUpdate = true;
  }

  /* lightning */
  const strip = new THREE.InstancedBufferGeometry(), pos = [], idx = []; for (let i = 0; i < STEPS; i++) for (const s of [-1, 1]) pos.push(i / (STEPS - 1), s, 0); for (let i = 0; i < STEPS - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
  strip.setAttribute('position', attr(pos, 3)); strip.setIndex(idx); const parts = Object.fromEntries([['aA', 3], ['aB', 3], ['aCa', 3], ['aCb', 3], ['aWhen', 3]].map(([k, n]) => { const a = each(Array(BOLTS * n).fill(0), n); strip.setAttribute(k, a); return [k, a]; }));
  strip.instanceCount = 0; const sparks = put(new THREE.Mesh(strip, material(bolt, { ...add, side: THREE.DoubleSide })), 3); sparks.visible = false;
  const spine = createSpine(U); put(spine.mesh, 3);

  let lead = null, inside = null, dim = 0, goals = new Map(), fly = null, named = [], hover = null, box = { w: 1, h: 1 }, pad = { right: 0, left: 0, top: 0, bottom: 0 }, age = 99; const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3(), view = new THREE.Matrix4();

  /** bolts: [{ from, to, step, color, end }], each leaving after the ones before it have landed. body: a bloodline to build solid, { line: [{ star, color }], sides: [{ from, to, step, color }] }. */
  function light(ids, bolts, spots = null, body = null) {
    gather(spots); if (body) spine.show(body.line.map(l => ({ at: goal(l.star), color: l.color })), body.sides.map(b => ({ ...b, from: goal(b.from), to: goal(b.to) }))); else spine.hide();
    goals = new Map(); for (let i = 0; i < lit.length; i++) if (lit[i] > 0) goals.set(i, [0, 0]);
    const when = new Map(); bolts = bolts.slice(0, BOLTS);
    bolts.forEach((b, n) => {
      const delay = calm ? -9 : .5 + b.step * .55 + rnd(n) * .28; when.set(b.to, delay + .45);
      parts.aA.setXYZ(n, ...goal(b.from)); parts.aB.setXYZ(n, ...goal(b.to)); const ca = new THREE.Color(b.color); parts.aCa.setXYZ(n, ca.r, ca.g, ca.b); const cb = new THREE.Color(b.end ?? b.color); parts.aCb.setXYZ(n, cb.r, cb.g, cb.b); parts.aWhen.setXYZ(n, delay, rnd(n + 77), 0);
    });
    for (const a of Object.values(parts)) a.needsUpdate = true;
    for (const i of ids) goals.set(i, [1, when.get(i) ?? 0]);
    strip.instanceCount = bolts.length; sparks.visible = bolts.length > 0; age = calm ? 99 : 0; dim = ids.length ? 1 : 0;
  }
  function go(target, dist, high = null, cut = false, arrive = false, still = false) {
    dist = Math.min(dist, 150); rest = { target: target.clone(), dist };
    const dir = camera.position.clone().sub(controls.target).normalize(); if (high !== null) { dir.y = high; dir.normalize(); }
    if (cut && !calm && arrive) { camera.position.copy(target).addScaledVector(new THREE.Vector3(.75, .1, .65).normalize(), Math.min(148, dist * 1.7)); controls.target.copy(target); cut = false; }
    if (cut || calm) { controls.target.copy(target); camera.position.copy(target).addScaledVector(dir, dist); fly = null; return; }
    fly = { t: 0, time: arrive ? 4.2 : 2.3, a: controls.target.clone(), b: target.clone(), d0: camera.position.distanceTo(controls.target), d1: dist, spin: still ? 0 : .5, dir0: camera.position.clone().sub(controls.target).normalize(), dir1: dir };
  }
  let rest = { target: new THREE.Vector3(0, -1, 0), dist: 90 };
  const wide = () => { const half = Math.tan(camera.fov * Math.PI / 360), free = Math.max(.35, 1 - (pad.left + pad.right) / box.w); return RADIUS * 1.3 / half / Math.min(1.5, box.w / box.h * free); };
  camera.position.set(0, 60, 70); controls.addEventListener('start', () => { fly = null; });
  // Stars that have been called out of the galaxy, and where each is heading. Everything else stays home.
  const live = dots.attributes.position, away = new Map(), home = i => [sky.stars[i].x, sky.stars[i].y, sky.stars[i].z], goal = i => away.get(i)?.to ?? home(i);
  function gather(spots) {
    for (const [i, a] of away) if (!spots?.has(i)) Object.assign(a, { to: home(i), back: true });
    for (const [i, to] of spots ?? []) away.set(i, { to, back: false });
  }
  const facing = () => { const v = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0); v.y = 0; return v.normalize().toArray(); };
  const risen = i => U.uYear.value >= NOW || (born[i] > 0 && born[i] <= U.uYear.value);
  const project = (x, y, z) => { tmp.set(x, y, z).applyMatrix4(view); return tmp; };

  return {
    scene, camera, light, hands: { camera, controls, home: () => rest, flying: () => !!fly, stop: () => { fly = null; }, steer: (yaw, tilt) => { fly.yaw = (fly.yaw ?? 0) + yaw; fly.tilt = (fly.tilt ?? 0) + tilt; } },
    active: on => { controls.enabled = on; },
    resize(w, h, dpr, p) { box = { w, h }; pad = p; camera.aspect = w / h; camera.setViewOffset(w, h, (p.right - p.left) / 2, (p.bottom - p.top) / 2, w, h); camera.updateProjectionMatrix(); U.uScale.value = h * dpr / (2 * Math.tan(camera.fov * Math.PI / 360)); U.uThick.value = 5.5 * Math.tan(camera.fov * Math.PI / 360) * 2 / h; },
    /** Pulls back to the whole galaxy, or closes in on a set of points. */
    home: cut => go(new THREE.Vector3(0, -1, 0), wide(), .34, cut, cut),
    /** Fills the view with one region. */
    region: (r, cut) => go(new THREE.Vector3(...r.at), r.r * 1.12 / Math.tan(camera.fov * Math.PI / 360) / Math.min(1, box.w / box.h * Math.max(.4, 1 - (pad.left + pad.right) / box.w)), .62, cut),
    /** Faces a flat arrangement without turning, so rows stay rows. spots: every place that has to fit. */
    face(spots, cut) {
      const R = facing(), c = [0, 1, 2].map(k => (Math.min(...spots.map(p => p[k])) + Math.max(...spots.map(p => p[k]))) / 2), wideX = Math.max(...spots.map(p => Math.abs((p[0] - c[0]) * R[0] + (p[2] - c[2]) * R[2]))) + 2.2, tall = Math.max(...spots.map(p => Math.abs(p[1] - c[1]))) + 1.6, half = Math.tan(camera.fov * Math.PI / 360), k = (box.w - pad.left - pad.right) / box.h;
      c[1] -= box.w > 760 ? tall * .1 : 0; // room for the name at the bottom
      go(new THREE.Vector3(...c), Math.max(9, tall / half / (box.w > 760 ? .74 : .76), wideX / half / k), .1, cut, false, true);
    },
    close(points, least = 7, cut = false, high = .42) {
      const c = new THREE.Vector3(...points[0]), far = Math.max(0, ...points.map(p => c.distanceTo(tmp.set(...p)))), half = Math.tan(camera.fov * Math.PI / 360), free = Math.max(.4, 1 - (pad.left + pad.right) / box.w);
      go(c, clamp(far * 1.08 / half / Math.min(1, box.w / box.h * free), least, wide() * .95), high, cut);
    },
    /** Puts this many songs in orbit around a star, or none. */
    orbit(i, many = 0) {
      if (i === null || !many) { orbit = null; balls.visible = rings.visible = false; return; }
      const n = Math.min(MOST, many), c = colors[i], line = []; orbit = { star: i, on: null, hover: null, list: Array.from({ length: n }, (_, k) => ({ r: 1.55 + k * (n > 6 ? .22 : .4), a: k * 2.39996 + rnd(i + k) * 2, lean: .32 + (rnd(i * 3 + k) - .5) * .5, roll: (rnd(i * 5 + k) - .5) * .35, speed: .34 / (1 + k * .35), size: .1 + .05 * rnd(i + k * 9), at: [0, 0, 0] })) };
      orbit.list.forEach((o, k) => { const t = c.clone().offsetHSL((rnd(i + k * 3.7) - .5) * .5, .1, .06); planets.attributes.aColor.setXYZ(k, t.r, t.g, t.b); planets.attributes.aSize.setXY(k, o.size, 0); for (let s = 0; s < SIDES; s++) for (const e of [s, s + 1]) line.push(...spotOn(o, e / SIDES * Math.PI * 2, 1)); });
      planets.attributes.aColor.needsUpdate = true; planets.setDrawRange(0, n); rings.geometry.dispose(); rings.geometry = new THREE.BufferGeometry(); rings.geometry.setAttribute('position', attr(line, 3)); P.uShow.value = 0; balls.visible = rings.visible = true; turn(0);
    },
    /** The song at a point on screen, or null. */
    song(x, y) {
      if (!orbit) return null; let best = null, top = 22; view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); orbit.list.forEach((o, n) => { const p = project(...o.at), d = Math.hypot((p.x + 1) / 2 * box.w - x, (1 - p.y) / 2 * box.h - y); if (p.z < 1 && d < top) { top = d; best = n; } }); return best;
    },
    playing: n => { if (orbit) orbit.on = n; }, overSong: n => { if (orbit) orbit.hover = n; },
    name: list => { named = list; }, setHover: i => { hover = i; },
    pick(x, y, most = 20) {
      let best = null, top = 1e9; view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      for (const s of sky.stars) {
        if (!risen(s.i)) continue; const p = project(live.getX(s.i), live.getY(s.i), live.getZ(s.i)); if (p.z > 1) continue;
        const d = Math.hypot((p.x + 1) / 2 * box.w - x, (1 - p.y) / 2 * box.h - y); if (d > most) continue;
        const score = d - Math.min(9, s.size * 1.3) - (lit[s.i] > .5 ? 14 : dim * -4); if (score < top) { top = score; best = s.i; }
      }
      return best;
    },
    frame(dt) {
      U.uTime.value += calm ? 0 : dt; age += dt; U.uAge.value = age; U.uDim.value = lerp(U.uDim.value, dim * .86, 1 - Math.exp(-dt * 4)); if (calm) U.uDim.value = dim * .86; space.frame(); spine.tick(dt);
      U.uNear.value.forEach((v, r, all) => { all[r] = lerp(v, lead !== null ? (lead === r ? 1.8 : .3) : inside !== null && inside !== r ? .22 : 1, calm ? 1 : 1 - Math.exp(-dt * 5)); });
      U.uBeat.value.forEach((v, r, all) => { if (v) all[r] = v < .01 ? 0 : v * Math.exp(-dt * 6.5); });
      for (const [i, [goal, when]] of goals) if (age > when || calm) { lit[i] = calm ? goal : lerp(lit[i], goal, 1 - Math.exp(-dt * 7)); if (Math.abs(lit[i] - goal) < .01) { lit[i] = goal; goals.delete(i); } lights.needsUpdate = true; }
      for (const [i, a] of away) {
        const k = calm ? 1 : 1 - Math.exp(-dt * 4.5), p = [live.getX(i), live.getY(i), live.getZ(i)].map((v, n) => v + (a.to[n] - v) * k); live.setXYZ(i, ...p); live.needsUpdate = true;
        if (a.back && Math.hypot(...p.map((v, n) => v - a.to[n])) < .02) { live.setXYZ(i, ...a.to); away.delete(i); }
      }
      turn(dt);
      if (fly) {
        fly.t = Math.min(1, fly.t + dt / fly.time); const t = ease(fly.t), dir = fly.dir0.clone().lerp(fly.dir1, t).normalize().applyAxisAngle(UP, fly.spin * t); if (fly.yaw || fly.tilt) lean(dir, fly.yaw, fly.tilt);
        controls.target.lerpVectors(fly.a, fly.b, t); camera.position.copy(controls.target).addScaledVector(dir, fly.d0 ** (1 - t) * fly.d1 ** t); camera.lookAt(controls.target); if (fly.t >= 1) fly = null;
      } else controls.update(dt);
      camera.updateMatrixWorld(); view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      const list = named.map(n => { const spot = n.star === undefined ? n.at : [live.getX(n.star), live.getY(n.star), live.getZ(n.star)], p = project(...spot); const px = n.hub ? n.hub.r / Math.tan(camera.fov * Math.PI / 360) / Math.max(1, camera.position.distanceTo(tmp2.set(...n.hub.at))) * box.h / Math.min(box.h, box.w - pad.left - pad.right) : 0; return { ...n, fill: px, x: (p.x + 1) / 2 * box.w, y: (1 - p.y) / 2 * box.h, seen: p.z < 1, near: box.h / (2 * Math.tan(camera.fov * Math.PI / 360) * Math.max(.1, camera.position.distanceTo(tmp2.set(...spot)))), on: n.star === undefined ? U.uGrown.value[n.hub.i] > .12 : risen(n.star) && (lit[n.star] > .5 || !dim) }; });
      let over = null; if (hover !== null) { const p = project(live.getX(hover), live.getY(hover), live.getZ(hover)); over = { i: hover, x: (p.x + 1) / 2 * box.w, y: (1 - p.y) / 2 * box.h }; }
      if (orbit && orbit.hover !== null) { const p = project(...orbit.list[orbit.hover].at); over = { song: orbit.hover, x: (p.x + 1) / 2 * box.w, y: (1 - p.y) / 2 * box.h }; }
      onFrame(list, { moving: !!fly, dt, over });
    },
    /** The stars right in front of the camera, closest first: the ones worth naming as someone flies through. */
    around(most, reach) {
      const out = []; view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      for (const s of sky.stars) {
        const d = Math.hypot(s.x - camera.position.x, s.y - camera.position.y, s.z - camera.position.z); if (d > reach || d < 1 || !risen(s.i) || (inside !== null && s.region !== inside)) continue;
        const p = project(s.x, s.y, s.z); if (p.z < 1 && Math.abs(p.x) < .95 && Math.abs(p.y) < .95) out.push([d / (1 + s.size * .35), s.i]);
      }
      return out.sort((a, b) => a[0] - b[0]).slice(0, most).map(o => o[1]);
    },
    /** Shows the galaxy as it stood in a year, with how full each region was by then. No year means today. */
    time(year = NOW, full = null) { U.uYear.value = year; U.uGrown.value = sky.regions.map(r => full ? Math.sqrt(full[r.i]) : 1); },
    /** Lights up one region and lets the others fall back; null for all of them. */
    point_out: r => { lead = r; },
    /** Stands inside one region: what lies behind it steps back. */
    enter: r => { inside = r; },
    /** One hit of the song that is playing, felt by the bloodline and the cloud its artist is in. */
    hit(r, h) { spine.hit(h); if (h.kick && !calm) U.uBeat.value[r] = Math.max(U.uBeat.value[r], h.kick * .7); },
    /** One hit of the beat that is playing, felt by one region. */
    beat(r, power) { if (!calm) U.uBeat.value[r] = Math.max(U.uBeat.value[r], power); },
    /** One leg of a ride: over to this star, swinging a little to one side, while it burns brighter than the rest. */
    visit(i, last, swing) {
      if (last !== null) goals.set(last, [1, 0]); goals.set(i, [2, 0]); go(new THREE.Vector3(...goal(i)), box.w > 760 ? 9 : 11, .1, false, false, true); if (fly) { fly.time = 2.1; fly.spin = swing; }
    },
    calmDown: i => { if (i !== null) goals.set(i, [1, 0]); },
    point: goal, right: facing, spin: on => { controls.autoRotate = on && !calm; },
  };
}
