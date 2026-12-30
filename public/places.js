// The place each genre family lives in. Every place is centred under the structure and reacts to the drums.
import * as THREE from './vendor/three.js';

const rnd = seed => { const x = Math.sin(seed * 91.7 + 47.3) * 24634.6345; return x - Math.floor(x); };
const rgb = (r, g, b) => new THREE.Color(r, g, b);
const DREAMY = new Set(['cloud-rap', 'chillwave', 'ambient', 'dream-pop', 'shoegaze', 'sad-rap-drain-gang', 'ambient-pop', 'ethereal-wave', 'witch-house', 'plugg', 'pluggnb', 'wave', 'space-ambient', 'blackgaze']);
export const placeOf = node => DREAMY.has(node.slug) ? 'clouds' : { r: 'city', e: 'waves', w: 'hall' }[node.family] ?? 'hall';

// top, low: sky above and below the horizon. haze: glow along the horizon, which distant things fade into.
// lit: tops of the clouds. size, bands, ring, moons, tilt, seed: the planet behind the genre.
const PLAIN = { size: .235, bands: 0, ring: 0, moons: 0, tilt: 0, seed: 0, lit: rgb(.148, .175, .33), loft: .42, clouds: 0, aurora: 0, shafts: 0 };
const CLOUD_RAP = { ...PLAIN, top: rgb(.006, .008, .026), low: rgb(.022, .009, .02), haze: rgb(0, 0, 0), moon: rgb(.72, .76, 1), clouds: .62 };
export const WORLDS = {
  city: { ...PLAIN, top: rgb(.012, .005, .013), low: rgb(.02, .006, .006), haze: rgb(.10, .019, .009), moon: rgb(1, .45, .2), shafts: .25 },
  waves: { ...PLAIN, top: rgb(.002, .008, .016), low: rgb(.001, .007, .01), haze: rgb(.003, .028, .030), moon: rgb(.55, 1, .88), aurora: 1 },
  hall: { ...PLAIN, top: rgb(.012, .008, .005), low: rgb(.015, .009, .004), haze: rgb(.082, .043, .013), moon: rgb(1, .82, .5), shafts: 1 },
};
// Each family has its own kind of space: silver, Mars, a cold alien sea, and gold.
const SPACES = {
  p: { top: rgb(.006, .008, .026), low: rgb(.020, .009, .02), haze: rgb(.004, .005, .014), moon: rgb(.72, .76, 1), lit: rgb(.148, .175, .33) },
  r: { top: rgb(.014, .006, .008), low: rgb(.022, .006, .005), haze: rgb(.050, .013, .006), moon: rgb(1, .56, .34), lit: rgb(.27, .082, .036) },
  e: { top: rgb(.003, .009, .018), low: rgb(.002, .008, .013), haze: rgb(.003, .020, .026), moon: rgb(.55, .98, .92), lit: rgb(.050, .205, .235) },
  w: { top: rgb(.012, .008, .006), low: rgb(.016, .009, .005), haze: rgb(.044, .025, .008), moon: rgb(1, .82, .52), lit: rgb(.25, .150, .055) },
};
// A few genres are too well known for one look to be left to chance. hue is a turn around the colour wheel.
const SIGNATURE = {
  vaporwave: { base: 'p', hue: .16, size: .165, bands: .9, ring: 1, tilt: .35 }, 'synth-pop': { base: 'p', hue: .12, ring: .9, size: .14 }, techno: { hue: .03, bands: 0, ring: 1, size: .16, tilt: -.5 },
  phonk: { base: 'p', hue: .10, bands: .8, size: .2 }, 'dungeon-rap': { base: 'e', hue: -.12, bands: .3, size: .235, moons: 1 }, blues: { base: 'p', hue: -.05, bands: .7, size: .18 },
  'hip-hop': { hue: 0, bands: 1, size: .19, ring: 0, moons: 1 }, trap: { hue: -.025, bands: .25, size: .21, ring: 0 }, rage: { hue: -.05, bands: .5, size: .26, ring: 0 }, reggae: { base: 'w', hue: .10, bands: .8 },
};
const text = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0) % 100000 + 1; };
export function spaceOf(node) {
  if (node.slug === 'cloud-rap') return CLOUD_RAP;
  const seed = text(node.slug), pick = n => rnd(seed * .37 + n * 13.1), mark = SIGNATURE[node.slug] ?? {};
  const base = SPACES[mark.base ?? (DREAMY.has(node.slug) ? 'p' : node.family)] ?? SPACES.w, turn = mark.hue ?? (node.family === 'w' ? pick(1) * -.055 : (pick(1) - .5) * .11), out = {};
  for (const [k, c] of Object.entries(base)) out[k] = c.clone().offsetHSL(turn, 0, 0);
  return { ...PLAIN, ...out, size: .115 + pick(2) ** 1.4 * .115, bands: pick(3) > .35 ? .35 + pick(4) * .65 : 0, ring: pick(5) > .62 ? .6 + pick(6) * .4 : 0, moons: pick(7) > .5 ? 1 : 0, tilt: (pick(8) - .5) * 1.5, seed: pick(9) * 6,
    loft: .30 + pick(10) * .26, clouds: .5 + pick(11) * .2, aurora: node.family === 'e' && !mark.base && pick(12) > .5 ? .3 + pick(13) * .35 : 0, shafts: node.family === 'w' ? pick(14) * .6 : 0, ...Object.fromEntries(Object.entries(mark).filter(([k]) => k !== 'base' && k !== 'hue')) };
}

const SHARED = /* glsl */`
uniform float uTime, uKick, uSnare, uIn, uGround; uniform vec3 uEnv, uHaze, uTint; uniform vec4 uBeats;
float hash1(float n){ return fract(sin(n * 91.7) * 43758.5453); }
// Rings of energy leaving the centre, one per recent kick.
float ripple(float r){ vec4 d = vec4(r) - uBeats * 26.; vec4 e = exp(-d * d / 9.) * exp(-uBeats * .9); return e.x + e.y + e.z + e.w; }
// Clears whatever stands between the camera and the genres.
float clearing(vec2 at){
  vec3 c = cameraPosition - uEnv; float flat_ = length(c.xz) / max(1., length(c)), side = dot(normalize(at), c.xz / max(.001, length(c.xz)));
  return mix(1., smoothstep(.5, -.1, side), smoothstep(.25, .6, flat_)) * smoothstep(uGround - 1., uGround + 5., cameraPosition.y);
}
vec3 distant(vec3 c, float d){ return mix(c, uHaze, smoothstep(50., 135., d) * .93); }`;

const city = {
  vertexShader: SHARED + /* glsl */`
  attribute vec4 aSite; attribute vec3 aBody; varying vec3 vN, vW; varying vec2 vU; varying vec3 vSite; varying float vTop, vR;
  void main(){
    float up = clearing(aSite.xy), tall = aBody.z * uIn * up; vec3 p = position; p.xz *= aBody.xy; p.y = (p.y + .5) * tall; float a = aSite.z; mat2 m = mat2(cos(a), -sin(a), sin(a), cos(a));
    p.xz = m * p.xz; vN = normal; vN.xz = m * vN.xz; p.y *= aSite.w; vN.y *= aSite.w; p.xz += aSite.xy; p += uEnv; p.y += uGround;
    vec2 side = abs(normal.x) > .5 ? vec2(position.z * aBody.y, 0.) : vec2(position.x * aBody.x, 0.); vU = vec2(side.x, (position.y + .5) * tall); vTop = tall; vR = length(aSite.xy);
    vSite = vec3(hash1(aSite.x + aSite.y * 3.), hash1(aSite.y * 7.), aSite.w); vW = p; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
  }`,
  fragmentShader: SHARED + /* glsl */`
  varying vec3 vN, vW; varying vec2 vU; varying vec3 vSite; varying float vTop, vR;
  void main(){
    if (vTop < .05) discard;
    float dist = distance(cameraPosition, vW), wall = step(abs(vN.y), .5), hit = ripple(vR);
    vec3 V = normalize(cameraPosition - vW), c = vec3(.006,.004,.007) + uTint * pow(1. - max(dot(normalize(vN), V), 0.), 4.) * .10;
    // Lit floors climb and fall like the bars of an equalizer.
    float level = vTop * clamp(.28 + .34 * sin(uTime * (.5 + vSite.x) + vSite.y * 30.) * sin(uTime * .31 + vSite.x * 17.) + hit * .75, .06, .97);
    if (vSite.x > .24) {
      vec2 g = vec2(vU.x * 1.9, vU.y * 1.25), id = floor(g), f = fract(g); float aa = clamp(dist * .0055, .04, .3);
      float pane = smoothstep(.12, .12 + aa, f.x) * smoothstep(.88, .88 - aa, f.x) * smoothstep(.25, .25 + aa, f.y) * smoothstep(.75, .75 - aa, f.y);
      float on = smoothstep(level + .4, level - .4, vU.y), home = step(.86, hash1(id.x * 3.1 + id.y * 17. + vSite.x * 99.));
      float peak = smoothstep(.9, 0., abs(vU.y - level));
      c += wall * pane * (mix(uTint, vec3(1.,.72,.4), vSite.y * .55) * on * (.95 + hit * 1.4) + vec3(1.,.8,.5) * home * .22 + uTint * peak * 2.8);
    } else {
      float w = 3.1; vec2 q = vec2(vU.x, mod(vU.y, w) - w * .5) / (w * .43); float r = length(q) * (1. - hit * .10), aa = clamp(dist * .012, .02, .3);
      float cone = smoothstep(1., 1. - aa, r), rim = smoothstep(.12 + aa, 0., abs(r - .95)), cap = smoothstep(.12 + aa, 0., abs(r - .34));
      c += wall * (uTint * (rim * (.55 + hit * 2.6) + cap * (.2 + hit * 1.5)) + cone * uTint * .035 * (.5 + .5 * sin(r * 26. - uTime * 2.)));
    }
    c = distant(c, dist); if (vSite.z < 0.) c *= .55 * exp(-(uGround + uEnv.y - vW.y) * .05);
    gl_FragColor = vec4(c, 1.);
  }`,
};

const water = {
  vertexShader: SHARED + /* glsl */`varying vec3 vW; void main(){ vec3 p = vec3(position.x, 0., position.y) + uEnv; p.y += uGround; vW = p; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
  fragmentShader: SHARED + /* glsl */`
  varying vec3 vW;
  void main(){
    vec2 q = vW.xz - uEnv.xz; float r = length(q), d = distance(cameraPosition, vW), hit = ripple(r);
    float rings = .5 + .5 * sin(r * 2.2 - uTime * 1.6), glint = pow(rings, 12.) * exp(-r * .07);
    vec3 V = normalize(cameraPosition - vW); float f = pow(1. - abs(V.y), 4.);
    vec3 c = distant(uTint * (glint * .10 + hit * .16 * exp(-r * .03)) + uHaze * f * .5, d);
    gl_FragColor = vec4(c, uIn * mix(.80, .60, f) * smoothstep(118., 80., r) * smoothstep(-1., 3., cameraPosition.y - uGround));
  }`,
};

const waves = {
  vertexShader: SHARED + /* glsl */`
  varying float vR, vH; varying vec3 vW;
  float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash1(i.x + i.y * 57.), hash1(i.x + 1. + i.y * 57.), f.x), mix(hash1(i.x + i.y * 57. + 57.), hash1(i.x + i.y * 57. + 58.), f.x), f.y); }
  void main(){
    float r = position.x, a = position.y; vec2 d = vec2(cos(a), sin(a)), p = d * r;
    // Peaks gather in bursts, like a waveform wrapped around the centre.
    float burst = pow(n2(d * 2.6 + r * .04 + uTime * .04), 2.6), fine = n2(p * .30 + vec2(uTime * .3, 0.)) + .28 * n2(p * .8 - uTime * .4);
    float h = burst * fine * (1.2 + min(r, 60.) * .21) * smoothstep(3., 16., r) + ripple(r) * 2.1 * smoothstep(1., 6., r);
    h *= uIn; vR = r; vH = h; vec3 w = vec3(p.x, h, p.y) + uEnv; w.y += uGround; vW = w; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.);
  }`,
  fragmentShader: SHARED + /* glsl */`
  varying float vR, vH; varying vec3 vW;
  void main(){
    float above = smoothstep(uGround - .5, uGround + 3., cameraPosition.y); if (above < .02) discard; // never cover the genres from below
    float x = vR * 1.3, w = max(fwidth(x), .0001), line = smoothstep(w * 1.7, w * .4, abs(fract(x) - .5)), blur = smoothstep(.25, .8, w);
    float d = distance(cameraPosition, vW), high = smoothstep(0., 6., vH), hit = ripple(vR);
    vec3 c = mix(uTint * .34, vec3(.42, 1., .86), high * .7) * mix(line, .16, blur) * (.16 + high * .75 + hit * 1.5);
    c = distant(vec3(.001,.004,.006) + c, d); gl_FragColor = vec4(mix(uHaze * .2, c, uIn), uIn * above * smoothstep(104., 84., vR));
  }`,
};

const PLACE = /* glsl */`
attribute vec4 aSite; attribute vec4 aLean; // x, z, facing, mirror / tilt, lift, scale, seed
vec3 stand(vec3 p, out float up){
  up = clearing(aSite.xy); float t = aLean.x + sin(uTime * .13 + aLean.w * 40.) * .025, a = aSite.z; p *= aLean.z; p.xy = mat2(cos(t), sin(t), -sin(t), cos(t)) * p.xy;
  p.xz = mat2(cos(a), sin(a), -sin(a), cos(a)) * p.xz; p.y += aLean.y * (1. + .06 * sin(uTime * .3 + aLean.w * 20.)) - (1. - uIn * up) * 46.; p.y *= aSite.w; p.xz += aSite.xy; p += uEnv; p.y += uGround; return p; }`;

const arches = {
  vertexShader: SHARED + PLACE + /* glsl */`
  varying vec3 vN, vW, vL; varying float vMirror, vR;
  void main(){ float up; vec3 p = stand(position, up); vN = stand(position + normal * .01, up) - p; vL = position; vW = p; vMirror = aSite.w; vR = length(aSite.xy); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
  fragmentShader: SHARED + /* glsl */`
  varying vec3 vN, vW, vL; varying float vMirror, vR;
  void main(){
    float under = (vW.y - uGround - uEnv.y) * vMirror; if (under < 0.) discard;
    vec3 N = normalize(vN), V = normalize(cameraPosition - vW), R = reflect(-V, N); float nv = max(dot(N, V), 0.), hit = ripple(vR);
    vec3 c = vec3(.010,.007,.004) + uTint * pow(1. - nv, 3.) * .55 + vec3(1.,.8,.5) * pow(max(dot(R, normalize(vec3(-.35,.75,.5))), 0.), 14.) * .8 + uTint * pow(max(-N.y, 0.), 2.) * .10;
    float seam = smoothstep(.06, .0, abs(fract(vL.y * .42) - .5) - .012); c += uTint * seam * (.12 + hit * 2.2);
    c = distant(c, distance(cameraPosition, vW)); if (vMirror < 0.) c *= .5; gl_FragColor = vec4(c, 1.);
  }`,
};
const strings = {
  vertexShader: SHARED + PLACE + /* glsl */`
  attribute vec2 aString; varying float vT, vR, vS; varying vec3 vW; varying float vMirror;
  void main(){
    float up, seed = aString.x + aLean.w * 9., hit = ripple(length(aSite.xy)), pluck = pow(.5 + .5 * sin(uTime * (.35 + .3 * hash1(seed)) + seed * 30.), 24.);
    vec3 q = position; q.x += sin(uTime * (22. + 9. * hash1(seed + 2.)) + aString.y * 6.283 * 2.) * sin(aString.y * 3.14159) * (.03 + pluck * .20 + hit * .34);
    vec3 p = stand(q, up); vT = pluck + hit * 1.6; vR = length(aSite.xy); vS = aString.y; vW = p; vMirror = aSite.w; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
  }`,
  fragmentShader: SHARED + /* glsl */`
  varying float vT, vR, vS; varying vec3 vW; varying float vMirror;
  void main(){ if ((vW.y - uGround - uEnv.y) * vMirror < 0.) discard; vec3 c = mix(uTint, vec3(1.,.9,.7), .3) * (.16 + vT * 1.5) * uIn * (vMirror < 0. ? .4 : 1.); gl_FragColor = vec4(c * smoothstep(120., 50., distance(cameraPosition, vW)), 1.); }`,
};

export function createPlaces(scene, U, hues) {
  const made = {};
  const place = (name, tint) => made[name] = { group: new THREE.Group(), uIn: { value: 0 }, uTint: { value: new THREE.Color(tint) } };
  const mat = (p, src, extra) => new THREE.ShaderMaterial({ ...src, uniforms: { ...U, uIn: p.uIn, uTint: p.uTint }, ...extra });
  const put = (p, geo, m, order = -5, Kind = THREE.Mesh) => { const o = new Kind(geo, m); o.frustumCulled = false; o.renderOrder = order; p.group.add(o); return o; };
  const copies = (base, attrs) => { const g = new THREE.InstancedBufferGeometry(); g.index = base.index; for (const k in base.attributes) g.setAttribute(k, base.attributes[k]); for (const [k, n, v] of attrs) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(v), n)); return g; };
  const pool = p => put(p, new THREE.CircleGeometry(120, 64), mat(p, water, { transparent: true, depthWrite: false, side: THREE.DoubleSide }), -3);

  { // city: rings of towers, denser and taller further out, each drawn twice for its reflection
    const p = place('city', hues.r), site = [], body = [];
    for (const mirror of [1, -1]) for (let i = 0; i < 620; i++) {
      const a = i * 2.39996 + rnd(i) * .3, r = 21 + 72 * Math.sqrt(i / 620) + rnd(i + 5) * 3, giant = rnd(i + 11) > .95 && r > 34;
      site.push(r * Math.cos(a), r * Math.sin(a), Math.round(rnd(i + 3) * 3) * .52 + a, mirror);
      body.push(1.5 + rnd(i + 21) * 2.6, 1.5 + rnd(i + 31) * 2.6, giant ? 24 + rnd(i) * 16 : (2.5 + rnd(i + 41) ** 2 * 12) * (.55 + r / 70));
    }
    put(p, copies(new THREE.BoxGeometry(1, 1, 1), [['aSite', 4, site], ['aBody', 3, body]]), mat(p, city, { side: THREE.DoubleSide })); pool(p);
  }
  { // waves: a polar sheet, so every line is a ring around the genre
    const p = place('waves', hues.e), R = 170, A = 320, v = [], ix = [];
    for (let i = 0; i <= R; i++) for (let j = 0; j <= A; j++) v.push(.6 + 104 * (i / R) ** 1.45, j / A * Math.PI * 2, 0);
    for (let i = 0; i < R; i++) for (let j = 0; j < A; j++) { const a = i * (A + 1) + j, b = a + A + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(ix);
    put(p, g, mat(p, waves, { side: THREE.DoubleSide, transparent: true }));
  }
  { // hall: two rings of pointed arches, a few broken loose and floating
    const p = place('hall', hues.w), W = 5.2, H = 15, ribs = [];
    const path = s => new THREE.CatmullRomCurve3([[-W, 0], [-W, H * .3], [-W, H * .62], [-W * .82, H * .82], [-W * .45, H * .96], [0, H * 1.08], [W * .45, H * .96], [W * .82, H * .82], [W, H * .62], [W, H * .3], [W, 0]].map(([x, y]) => new THREE.Vector3(x * s, y * (s < 1 ? .985 : 1), 0)));
    for (const [s, r, z] of [[1, .52, 0], [.9, .17, .42], [.9, .17, -.42], [1.1, .15, 0]]) { const t = new THREE.TubeGeometry(path(s), 60, r, 7); t.translate(0, 0, z); ribs.push(t); }
    for (const x of [-W, W]) for (const [y, r] of [[.4, 1.05], [H * .6, .82]]) { const c = new THREE.CylinderGeometry(r, r * 1.12, .7, 8); c.translate(x, y, 0); ribs.push(c); }
    const pos = [], nor = [];
    for (const g of ribs) { const f = g.toNonIndexed(); pos.push(...f.attributes.position.array); nor.push(...f.attributes.normal.array); }
    const arch = new THREE.BufferGeometry(); arch.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); arch.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    const site = [], lean = [];
    for (const mirror of [1, -1]) for (const [n, r, k] of [[13, 33, 1], [17, 56, 1.55], [16, 84, 2.3]]) for (let i = 0; i < n; i++) {
      const s = i + r, a = (i + (r > 40 ? .5 : 0)) / n * Math.PI * 2, loose = rnd(s) > .74;
      site.push(r * Math.cos(a), r * Math.sin(a), Math.PI / 2 - a + (loose ? (rnd(s + 1) - .5) * .9 : 0), mirror); lean.push(loose ? (rnd(s + 2) - .5) * .8 : 0, loose ? 3 + rnd(s + 3) * 9 : 0, k * (.92 + rnd(s + 4) * .2), rnd(s + 5));
    }
    const attrs = [['aSite', 4, site], ['aLean', 4, lean]]; put(p, copies(arch, attrs), mat(p, arches, { side: THREE.DoubleSide }));
    const sv = [], sa = [], N = 9, SEG = 26, roof = x => { const c = path(1), pts = c.getPoints(200); return pts.reduce((b, q) => Math.abs(q.x - x) < Math.abs(b.x - x) && q.y > H * .6 ? q : b, new THREE.Vector3(99, H, 0)).y; };
    for (let i = 0; i < N; i++) { const x = (i - (N - 1) / 2) * W * .19, top = roof(x); for (let j = 0; j < SEG; j++) for (const k of [j, j + 1]) { sv.push(x, top * k / SEG, 0); sa.push(i, k / SEG); } }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sv, 3)); sg.setAttribute('aString', new THREE.Float32BufferAttribute(sa, 2));
    put(p, copies(sg, attrs), mat(p, strings, { blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }), -4, THREE.LineSegments); pool(p);
  }
  for (const p of Object.values(made)) { p.group.visible = false; scene.add(p.group); }

  let now = 'clouds', goal = CLOUD_RAP;
  const sky = Object.fromEntries(Object.entries(CLOUD_RAP).map(([k, v]) => [k, v.isColor ? v.clone() : v]));
  return {
    sky,
    go: (name, air, cut) => { now = name; goal = air; if (cut) { for (const k in made) made[k].uIn.value = +(k === now); for (const k in sky) sky[k] = goal[k].isColor ? goal[k].clone() : goal[k]; } },
    step: dt => {
      const t = 1 - Math.exp(-dt * 1.7);
      for (const k in made) { const p = made[k], want = +(k === now), v = p.uIn; v.value += Math.max(-dt * .9, Math.min(dt * .55, want - v.value)); p.group.visible = v.value > .004; }
      for (const k in sky) { const g = goal[k]; if (g.isColor) sky[k].lerp(g, t); else sky[k] += (g - sky[k]) * t; }
    },
  };
}
