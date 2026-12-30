// Everything around the artist galaxy: the glowing sky, other galaxies far off, stars to fly through, and the black hole in the middle.
// None of it stands for an artist, so nothing here can be clicked.
import * as THREE from './vendor/three.js';

const NOISE = /* glsl */`
float h3(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float vn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
float fbm(vec3 p){ float s = 0., a = .5; for (int i = 0; i < OCT; i++) { s += a * vn(p); p = p * 2.03 + 17.1; a *= .5; } return s; }`;

// Painted once into six small pictures, so the heavy cloud maths never runs again.
const paint = {
  defines: { OCT: 6 },
  vertexShader: /* glsl */`varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
  fragmentShader: NOISE + /* glsl */`
  varying vec3 vD;
  void main(){
    vec3 d = normalize(vD), w = vec3(fbm(d * 1.7 + 3.), fbm(d * 1.7 + 11.), fbm(d * 1.7 + 23.)) - .5, q = d + w * 1.25;
    float river = exp(-pow(dot(d, normalize(vec3(.34, .8, -.42))) * 1.75 + w.x * 1.1, 2.)), body = smoothstep(.36, .78, fbm(q * 2.3)), veil = pow(1. - abs(fbm(q * 3.4 + 5.) * 2. - 1.), 5.), dust = smoothstep(.44, .68, fbm(q * 4.6 + 40.));
    float a = smoothstep(.34, .64, fbm(d * 1.25 + 60.)), b = smoothstep(.38, .66, fbm(d * 1.5 + 90.));
    vec3 ink = mix(mix(vec3(.30, .10, .72), vec3(.05, .42, .62), a), mix(vec3(.86, .16, .34), vec3(.95, .52, .20), a), b * .8);
    vec3 c = mix(vec3(.006, .007, .022), vec3(.022, .010, .040), smoothstep(-.7, .8, d.y + w.y));
    c += ink * body * (.07 + .34 * river) * (1. - dust * .82); c += mix(ink, vec3(1., .86, .8), .35) * veil * (.03 + .16 * river) * body * (1. - dust * .6);
    gl_FragColor = vec4(c, 1.);
  }`,
};
const back = {
  vertexShader: /* glsl */`varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }`,
  // The same sky read twice, turning at two speeds, so the clouds brighten and fade as they pass over each other.
  fragmentShader: /* glsl */`uniform samplerCube uSky; uniform float uTime, uDim; varying vec3 vD;
  vec3 turn(vec3 d, float a){ float c = cos(a), s = sin(a); return vec3(c * d.x - s * d.z, d.y, s * d.x + c * d.z); }
  void main(){ vec3 c = textureCube(uSky, turn(vD, uTime * .003)).rgb, o = textureCube(uSky, turn(vD.zxy, -uTime * .011)).rgb; gl_FragColor = vec4(pow(c, vec3(1.35)) * (1.25 + 3.6 * dot(o, vec3(.4))) * (1. - uDim * .4), 1.); }`,
};
const far = {
  vertexShader: /* glsl */`attribute vec3 aAt, aX, aY, aColor; attribute vec2 aKind; varying vec2 vU, vKind; varying vec3 vC; void main(){ vU = position.xy * 2.; vKind = aKind; vC = aColor; gl_Position = projectionMatrix * viewMatrix * vec4(aAt + aX * vU.x + aY * vU.y, 1.); }`,
  fragmentShader: `#define OCT 3\n${NOISE}` + /* glsl */`
  uniform float uTime, uDim; varying vec2 vU, vKind; varying vec3 vC;
  void main(){
    float r = length(vU); if (r > 1.) discard; float a = atan(vU.y, vU.x) + uTime * .012, wave = .5 + .5 * cos(vKind.x * a - log(r + .06) * 5.2), n = fbm(vec3(vU * 7., vKind.y * 40.));
    float arms = pow(wave, 1.8) * smoothstep(1., .25, r) * exp(-r * 1.7) * (.35 + 1.5 * n), core = exp(-r * r * 90.) * 1.3 + exp(-r * 11.) * .5;
    gl_FragColor = vec4((mix(vC, vec3(.62, .74, 1.), r) * arms + vec3(1., .86, .7) * core) * 1.15 * smoothstep(1., .7, r) * (1. - uDim * .5), 1.);
  }`,
};
const motes = {
  vertexShader: /* glsl */`
  attribute vec3 aColor; attribute vec2 aKind; uniform float uTime, uScale, uDim; varying vec3 vC; varying float vA, vBig;
  void main(){
    vec4 v = viewMatrix * vec4(position, 1.); float f = max(.5, -v.z), px = uScale * aKind.x / f; vBig = smoothstep(6., 16., px); gl_PointSize = clamp(px, 2.2, 46.);
    vA = min(1.3, px / 1.7) * (.7 + .3 * sin(uTime * (.3 + aKind.y) + aKind.y * 70.)) * smoothstep(.8, 5., f) * (1. - uDim * .35); vC = aColor; gl_Position = projectionMatrix * v;
  }`,
  fragmentShader: /* glsl */`varying vec3 vC; varying float vA, vBig; void main(){ vec2 q = (gl_PointCoord - .5) * 2.; float d = length(q), s = exp(-d * d * 9.) + (exp(-abs(q.x) * 30.) * exp(-abs(q.y) * 3.6) + exp(-abs(q.y) * 30.) * exp(-abs(q.x) * 3.6)) * vBig * .6; gl_FragColor = vec4(vC * s * vA * smoothstep(1., .75, d), 1.); }`,
};
const comet = {
  vertexShader: /* glsl */`
  attribute float aSeed; uniform float uTime; varying vec2 vU; varying float vA; float h(float n){ return fract(sin(n * 78.233) * 43758.5453); }
  void main(){
    float beat = uTime / 11. + aSeed, n = floor(beat) + aSeed * 31., t = fract(beat) * 11. / 1.7; vU = position.xy + .5; vA = t < 1. ? sin(t * 3.14159) : 0.;
    float a = h(n) * 6.283, up = h(n + 2.) * 1.3 - .35; vec3 at = vec3(cos(a) * cos(up), sin(up), sin(a) * cos(up)) * 120., way = normalize(cross(at, vec3(h(n + 5.) - .5, h(n + 6.) - .2, h(n + 7.) - .5)));
    vec4 p = viewMatrix * vec4(at + way * (t * 62. - (1. - vU.x) * 20.), 1.); vec2 dir = normalize((viewMatrix * vec4(way, 0.)).xy + 1e-4); p.xy += vec2(-dir.y, dir.x) * position.y * .75; gl_Position = projectionMatrix * p; if (vA <= 0.) gl_Position = vec4(2., 2., 2., 1.);
  }`,
  fragmentShader: /* glsl */`uniform float uDim; varying vec2 vU; varying float vA; void main(){ float y = abs(vU.y - .5) * 2., x = clamp(vU.x, .001, 1.); gl_FragColor = vec4(mix(vec3(.35, .5, 1.), vec3(1., .95, .9), x * x) * pow(x, 2.6) * smoothstep(x, 0., y) * vA * (1. - uDim * .6) * 1.6, 1.); }`,
};
// The disc is drawn in two halves: the far one, then the black ball and its ring of bent light, then the near one across the front.
const disc = {
  vertexShader: /* glsl */`uniform vec3 uAt; varying vec2 vP; varying float vSide; void main(){ vP = position.xy * 2.; vec3 w = uAt + vec3(vP.x, vP.x * .16, vP.y) * REACH; vec3 c = cameraPosition - uAt; vSide = dot(normalize(c.xz), vP); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`,
  fragmentShader: `#define OCT 4\n${NOISE}` + /* glsl */`
  uniform float uTime, uHeart; varying vec2 vP; varying float vSide;
  void main(){
    if (vSide * NEAR < 0.) discard; float r = length(vP); if (r > 1. || r < .3) discard;
    float a = atan(vP.y, vP.x), s = a + 1.1 / (r + .12) - uTime * .55, n = fbm(vec3(cos(s) * 2.2, sin(s) * 2.2, r * 15. - uTime * .12)), rings = .5 + .5 * sin(r * 62. + n * 7.);
    float heat = smoothstep(.3, .36, r) * pow(1. - r, 1.5), lit = heat * (.05 + 2.6 * n * n * n + .75 * rings * n * n); vec3 c = mix(vec3(1.25, .20, .16), mix(vec3(1.3, .55, .16), vec3(1.2, 1.1, 1.05), smoothstep(.55, .32, r)), smoothstep(.95, .5, r));
    gl_FragColor = vec4(c * lit * 1.75 * (1. + .45 * cos(a - 1.)) * uHeart, 1.);
  }`,
};
const hole = {
  vertexShader: /* glsl */`uniform vec3 uAt; varying vec2 vU; void main(){ vU = position.xy * 2.; vec4 v = viewMatrix * vec4(uAt, 1.); v.xy += vU * REACH * .62; gl_Position = projectionMatrix * v; }`,
  fragmentShader: /* glsl */`uniform float uTime, uHeart; varying vec2 vU;
  void main(){
    float r = length(vU) / .62, ball = smoothstep(.275, .262, r), e = r - .285, ring = exp(-e * e * 14000.) * 1.5 + (e > 0. ? exp(-e * 30.) * .28 : 0.), bend = exp(-pow((length(vU * vec2(.94, 1.)) / .62 - .35) * 24., 2.)) * smoothstep(-.1, .2, vU.y) * .5, halo = exp(-r * 3.4) * .16 * smoothstep(1.6, .6, r);
    vec3 c = vec3(1.2, .95, .75) * ring + vec3(1.25, .55, .2) * bend + vec3(1., .45, .3) * halo; gl_FragColor = vec4(c * (1. - ball) * uHeart, ball * uHeart);
  }`,
};
const jet = {
  vertexShader: /* glsl */`uniform vec3 uAt; varying vec2 vU; void main(){ vU = vec2(position.x * 2., position.y * 2.); vec3 c = normalize(vec3(cameraPosition.x - uAt.x, 0., cameraPosition.z - uAt.z)), side = vec3(c.z, 0., -c.x), axis = normalize(vec3(-.16, 1., 0.)); gl_Position = projectionMatrix * viewMatrix * vec4(uAt + side * vU.x * 2.6 + axis * vU.y * 21., 1.); }`,
  fragmentShader: `#define OCT 3\n${NOISE}` + /* glsl */`
  uniform float uTime, uHeart; varying vec2 vU;
  void main(){ float y = min(1., abs(vU.y)), x = abs(vU.x), w = .07 + y * .42, n = fbm(vec3(vU.x * 5. / w * .2, y * 9. - uTime * 1.5, sign(vU.y) * 9.)), beam = exp(-pow(x / w, 2.) * 3.), thread = exp(-pow(x / (w * .22), 2.) * 2.);
    gl_FragColor = vec4((mix(vec3(.75, .85, 1.), vec3(.34, .26, 1.), y) * beam * (.12 + .9 * n * n) + vec3(.9, .95, 1.) * thread * .35) * pow(1. - y, 2.2) * smoothstep(.035, .09, y) * .85 * uHeart, 1.); }`,
};

/** Adds it all to the scene. U holds the shared uniforms; reach is how wide the black hole's disc is. */
export function deepSpace({ renderer, scene, U, tint, add, rnd, reach = 7.5, at = [0, 0, 0], small }) {
  const T = Object.assign(U, { uSky: { value: null }, uHeart: { value: 1 }, uAt: { value: new THREE.Vector3(...at) } }), REACH = reach.toFixed(2);
  const put = (geo, src, order, extra = add) => { const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ ...src, uniforms: T, ...extra })); m.frustumCulled = false; m.renderOrder = order; scene.add(m); return m; };
  const plane = new THREE.PlaneGeometry(1, 1), many = rows => { const g = new THREE.InstancedBufferGeometry(); g.index = plane.index; g.setAttribute('position', plane.attributes.position); for (const [k, n, list] of rows) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(list), n)); return g; };

  // Half-float so the dark parts don't show bands. About 12 MB on a computer, 3 MB on a phone.
  const target = new THREE.WebGLCubeRenderTarget(small ? 256 : 512, { type: THREE.HalfFloatType, generateMipmaps: false }), room = new THREE.Scene(), ball = new THREE.SphereGeometry(10, 32, 20), brush = new THREE.ShaderMaterial({ ...paint, side: THREE.BackSide, depthTest: false }), eye = new THREE.CubeCamera(.1, 50, target);
  room.add(new THREE.Mesh(ball, brush)); eye.update(renderer, room); brush.dispose(); T.uSky.value = target.texture;
  put(ball, back, -10, { side: THREE.BackSide, depthWrite: false, depthTest: false });

  /* other galaxies, too far away to reach */
  const spots = [], xs = [], ys = [], inks = [], sorts = [], cs = ['#ff9a6b', '#7fd8ff', '#c58bff', '#ffd08a', '#ff7fa8'].map(c => new THREE.Color(c));
  for (let i = 0; i < 26; i++) {
    const a = i * 2.39996 + rnd(i), y = 1 - (i + .5) / 13, r = Math.sqrt(1 - y * y), d = 130 + rnd(i + 2) * 90, p = new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r), size = d * (y > .12 ? (i % 4 === 0 ? .13 : .05 + .04 * rnd(i + 4)) : .012 + .016 * rnd(i + 4));
    const x = new THREE.Vector3(rnd(i + 5) - .5, rnd(i + 6) - .5, rnd(i + 7) - .5).cross(p).normalize(), up = p.clone().cross(x).normalize().multiplyScalar(.25 + .65 * rnd(i + 8)).addScaledVector(p, .5), c = cs[i % 5];
    spots.push(...p.multiplyScalar(d)); xs.push(...x.multiplyScalar(size)); ys.push(...up.multiplyScalar(size)); inks.push(c.r, c.g, c.b); sorts.push(2 + (i % 4 === 3), rnd(i + 9));
  }
  put(many([['aAt', 3, spots], ['aX', 3, xs], ['aY', 3, ys], ['aColor', 3, inks], ['aKind', 2, sorts]]), far, -8, { ...add, side: THREE.DoubleSide });

  /* stars at every depth outside the disc: the near ones slide past as you move */
  const n = small ? 1800 : 4200, pos = [], col = [], kind = [], white = new THREE.Color('#dfe8ff');
  for (let i = 0; i < n; i++) {
    const a = rnd(i + .1) * 6.28318, y = rnd(i + .2) * 2 - 1, r = Math.sqrt(1 - y * y), d = 46 + 150 * rnd(i + .3) ** 1.3, c = white.clone().lerp(cs[i % 5], rnd(i + .4) ** 2 * .8), big = rnd(i + .5);
    pos.push(Math.cos(a) * r * d, y * d, Math.sin(a) * r * d); col.push(c.r, c.g, c.b); kind.push(d * (big > .985 ? .0125 : .0017 + .0032 * big), rnd(i + .6));
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aColor', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('aKind', new THREE.Float32BufferAttribute(kind, 2));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ ...motes, uniforms: T, ...add })); m.frustumCulled = false; m.renderOrder = -7; scene.add(m);

  put(many([['aSeed', 1, [.13, .47, .81]]]), comet, -6, { ...add, side: THREE.DoubleSide });

  const both = { ...add, side: THREE.DoubleSide }, defines = { REACH };
  const heart = [put(plane, jet, 5, both), put(plane, disc, 6, { ...both, defines: { REACH, NEAR: '-1.' } }), put(plane, hole, 7, { ...add, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, defines }), put(plane, disc, 8, { ...both, defines: { REACH, NEAR: '1.' } })];
  /** With an artist picked, the black hole steps back so their people have the stage. */
  return { frame() { T.uHeart.value = Math.max(0, 1 - U.uDim.value * 1.17); for (const h of heart) h.visible = T.uHeart.value > .01; } };
}
