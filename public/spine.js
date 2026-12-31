// The solid body of a bloodline: two strands wound around each other, rungs between them, a bead for every artist and a branch out to everyone else who fed in.
// It has real width in every direction, so it looks the same from the side as from the front. Current runs over it: it crackles along both strands and leaps between them, more of it when the music hits.
import { calm } from './dom.js';
import * as THREE from './vendor/three.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), TURN = Math.PI * 2, UP = V(0, 1, 0);
const look = {
  vertexShader: /* glsl */`attribute vec3 aColor; attribute vec3 aBorn; uniform vec4 uWaves, uForce; uniform float uSnare; varying vec3 vN, vE, vC; varying vec3 vP; varying vec2 vB; varying float vW, vK;
  // Every kick sends a swell down the line from the artist, every snare lights the rungs.
  void main(){ vec4 far = aBorn.y - uWaves * 5.5, w = uForce * exp(-far * far * 1.5) * exp(-uWaves * .75) * step(uWaves, vec4(8.)); vW = min(1.4, w.x + w.y + w.z + w.w); vK = aBorn.z == 1. ? uSnare * exp(-aBorn.y * .12) : 0.; vec4 v = viewMatrix * vec4(position + normal * (vW * (aBorn.z > 1.5 ? .26 : .12) + vK * .035), 1.); vE = -v.xyz; vN = (viewMatrix * vec4(normal, 0.)).xyz; vC = aColor; vB = aBorn.xy; vP = position; gl_Position = projectionMatrix * v; }`,
  fragmentShader: /* glsl */`uniform float uAge, uTime; varying vec3 vN, vE, vC, vP; varying vec2 vB; varying float vW, vK;
  float h(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
  float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); vec2 o = vec2(0., 1.); return mix(mix(mix(h(i), h(i + o.yxx), f.x), mix(h(i + o.xyx), h(i + o.yyx), f.x), f.y), mix(mix(h(i + o.xxy), h(i + o.yxy), f.x), mix(h(i + o.xyy), h(i + o.yyy), f.x), f.y), f.z); }
  void main(){
    float age = uAge - vB.x; if (age < 0.) discard;
    vec3 n = normalize(vN), e = normalize(vE), key = normalize(vec3(-.55, .75, .6)); float day = dot(n, key) * .5 + .5, shine = pow(max(0., dot(n, normalize(key + e))), 38.), rim = pow(1. - max(0., dot(n, e)), 3.);
    // A soft pulse climbs from the oldest influence up to the artist.
    float run = exp(-abs(fract(vB.y * .11 + uTime * .1) - .5) * 26.);
    // Dark and polished, with the colour in the light that catches it.
    vec3 cold = mix(vC, vec3(.22, .34, .75), .3); vec3 c = cold * (.018 + .2 * day * day * day) + mix(vC, vec3(.35, .6, 1.), .6) * rim * .6 + vec3(.85, .92, 1.) * shine * .55; c += vC * (run * .22 + exp(-age * 5.) * .5 + vW * .13 + vK * .45);
    // Thin threads of current that jump to a new path several times a second.
    float tick = floor(uTime * 13.), a = n3(vP * 2.7 + tick * 3.7) + .22 * n3(vP * 9. - tick * 5.1), thread = 1. - smoothstep(0., .03 + vW * .02, abs(a - .61)), live = smoothstep(.56, .8, n3(vec3(vB.y * 1.7 - uTime * 1.9, tick * .13, 4.))) * .75 + run * .6 + vW * .9 + vK;
    c += mix(vC, vec3(.72, .87, 1.), .72) * thread * min(1.4, live) * 1.3;
    gl_FragColor = vec4(c, 1.);
  }`,
};

/** A smooth way through the points, so the strand bends past each artist instead of turning a corner. */
function through(points) {
  const at = i => points[Math.max(0, Math.min(points.length - 1, i))];
  return u => { const i = Math.min(points.length - 2, Math.floor(u)), t = u - i, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)], mix = k => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3); return V(mix('x'), mix('y'), mix('z')); };
}

const ARCS = 26, POINTS = 13, arcs = {
  vertexShader: /* glsl */`attribute vec3 aNext; attribute vec2 aSide; attribute vec4 aInk; varying vec4 vI; varying float vS;
  void main(){ vec4 a = viewMatrix * vec4(position, 1.), b = viewMatrix * vec4(aNext, 1.); vec2 d = b.xy - a.xy; float l = max(length(d), 1e-4); a.xy += vec2(-d.y, d.x) / l * aSide.x * (.075 + .0016 * -a.z); vS = aSide.x; vI = vec4(aInk.rgb, aInk.a * aSide.y); gl_Position = projectionMatrix * a; }`,
  fragmentShader: /* glsl */`varying vec4 vI; varying float vS; void main(){ float d = abs(vS), core = 1. - smoothstep(.1, .24, d), halo = pow(1. - d, 3.) * .28; gl_FragColor = vec4((mix(vI.rgb, vec3(.86, .94, 1.), core * .85) * (core * 1.5 + halo)) * vI.a, 1.); }`,
};

export function createSpine(uniforms) {
  const W = { uWaves: { value: new THREE.Vector4(9, 9, 9, 9) }, uForce: { value: new THREE.Vector4() }, uSnare: { value: 0 } }, mesh = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial({ ...look, uniforms: { ...uniforms, ...W }, transparent: true, depthTest: true, depthWrite: true })); mesh.frustumCulled = false; mesh.visible = false;
  // The sparks: each a jagged line that lives for a moment and then strikes somewhere else.
  const net = new THREE.BufferGeometry(), many = ARCS * POINTS * 2, room = { position: new Float32Array(many * 3), aNext: new Float32Array(many * 3), aSide: new Float32Array(many * 2), aInk: new Float32Array(many * 4) }, order = [];
  for (let a = 0; a < ARCS; a++) for (let k = 0; k < POINTS - 1; k++) { const q = (a * POINTS + k) * 2; order.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } net.setIndex(order); for (const [k, v] of Object.entries(room)) net.setAttribute(k, new THREE.BufferAttribute(v, v.length / many).setUsage(35048));
  const sparks = new THREE.Mesh(net, new THREE.ShaderMaterial({ ...arcs, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); sparks.frustumCulled = false; sparks.renderOrder = 4; sparks.visible = !calm; mesh.add(sparks);
  let held = null, bolts = [], since = 0, power = 0; const any = (a, b) => a + Math.random() * (b - a);
  /** One new spark: along a strand, across from one to the other, or off into the dark. where: about how far down, or anywhere. */
  function strike(kind, where = null, force = .6) {
    if (!held || calm || bolts.length >= ARCS) return; const { last, spot, way, hue, when, thick } = held, u = Math.max(.02, Math.min(last - .02, where === null ? any(0, last) : where + any(-.35, .35))); if (when(u) > uniforms.uAge.value) return;
    const n = Math.random() < .5 ? 0 : 1, long = kind === 'along' ? any(.3, .8) * (Math.random() < .5 ? -1 : 1) : any(-.12, .12), end = Math.max(.02, Math.min(last - .02, u + long)), out = p => p.clone().sub(way(u)).setY(0).normalize();
    const place = kind === 'along' ? t => { const p = spot(u + (end - u) * t, n); return p.add(out(p).multiplyScalar(thick * (1.5 + Math.sin(t * Math.PI) * 2.6))); } : kind === 'across' ? (a => b => t => a.clone().lerp(b, t))(spot(u, n))(spot(end, 1 - n)) : (a => b => t => a.clone().lerp(b, t))(spot(u, n))(spot(u, n).add(out(spot(u, n)).multiplyScalar(any(.6, 1.5))).add(V(any(-.2, .2), any(-.35, .35), any(-.2, .2))));
    bolts.push({ place, c: hue(u, n), left: any(.1, .24) + force * .1, full: .16, force, rough: kind === 'along' ? .13 : .12, fade: kind === 'off' });
  }
  function redraw() {
    const { position, aNext, aSide, aInk } = room; aInk.fill(0); const tip = V(); bolts.forEach((b, a) => {
      const pts = Array.from({ length: POINTS }, (_, k) => { const t = k / (POINTS - 1), j = b.rough * (k && (k < POINTS - 1 || b.fade) ? 1 : 0); return b.place(t).add(tip.set(any(-j, j), any(-j, j), any(-j, j))); });
      pts.forEach((p, k) => { const t = k / (POINTS - 1), to = pts[Math.min(POINTS - 1, k + 1)], from = k === POINTS - 1 ? pts[k - 1] : p, glow = Math.min(1, b.left / b.full) * b.force * (b.fade ? 1 - t : Math.min(1, .35 + Math.sin(t * Math.PI))); for (const s of [0, 1]) { const q = (a * POINTS + k) * 2 + s; position.set([p.x, p.y, p.z], q * 3); aNext.set([p.x + to.x - from.x, p.y + to.y - from.y, p.z + to.z - from.z], q * 3); aSide.set([s ? 1 : -1, 1], q * 2); aInk.set([b.c.r, b.c.g, b.c.b, glow], q * 4); } });
    }); for (const k of Object.keys(room)) net.attributes[k].needsUpdate = true;
  }
  function crackle(dt) {
    if (!held || calm || !mesh.visible) return; power *= Math.exp(-dt * 3); since += dt; if (since < .045) return; for (const b of bolts) b.left -= since; bolts = bolts.filter(b => b.left > 0);
    // Left alone it only ticks over. The longer the line, the more there is to spark.
    const calmly = Math.min(3, .5 + held.last * .22) * since * 7; for (let k = 0; k < calmly + power * 1.4; k++) if (Math.random() < calmly + power) strike(Math.random() < .62 ? 'along' : Math.random() < .6 ? 'across' : 'off', null, any(.6, 1) + power * .4); since = 0; redraw();
  }
  let pos, nor, ink, born, idx, sort = 0;
  /** A tube along places, each { p, r, c, b, s }: where, how thick, its colour, when it appears and how far down the line it is. */
  function tube(places, sides, closed = true) {
    const first = pos.length / 3, last = places.length - 1; let side = null;
    places.forEach(({ p, r, c, b, s }, i) => {
      const way = places[Math.min(last, i + 1)].p.clone().sub(places[Math.max(0, i - 1)].p).normalize(); side ??= V().crossVectors(way, Math.abs(way.y) > .9 ? V(1, 0, 0) : UP); side.addScaledVector(way, -side.dot(way)).normalize(); const up = V().crossVectors(way, side);
      for (let k = 0; k < sides; k++) { const a = k / sides * TURN, n = side.clone().multiplyScalar(Math.cos(a)).addScaledVector(up, Math.sin(a)); pos.push(p.x + n.x * r, p.y + n.y * r, p.z + n.z * r); nor.push(n.x, n.y, n.z); ink.push(c.r, c.g, c.b); born.push(b, s, sort); if (i < last) { const q = first + i * sides, m = (k + 1) % sides; idx.push(q + k, q + m, q + sides + k, q + m, q + sides + m, q + sides + k); } }
    });
    if (closed) for (const [i, o] of [[0, -1], [last, 1]]) { const { p, r, c, b, s } = places[i], way = places[Math.min(last, i + 1)].p.clone().sub(places[Math.max(0, i - 1)].p).normalize().multiplyScalar(o), tip = pos.length / 3; pos.push(p.x + way.x * r * .7, p.y + way.y * r * .7, p.z + way.z * r * .7); nor.push(way.x, way.y, way.z); ink.push(c.r, c.g, c.b); born.push(b, s, sort); for (let k = 0; k < sides; k++) idx.push(first + i * sides + k, first + i * sides + (k + 1) % sides, tip); }
  }
  const ball = new THREE.SphereGeometry(1, 16, 12);
  function bead(p, r, c, b, s) { const first = pos.length / 3, q = ball.attributes.position; for (let i = 0; i < q.count; i++) { const n = V().fromBufferAttribute(q, i); pos.push(p.x + n.x * r, p.y + n.y * r, p.z + n.z * r); nor.push(n.x, n.y, n.z); ink.push(c.r, c.g, c.b); born.push(b, s, 2); } for (const i of ball.index.array) idx.push(first + i); }

  return {
    mesh, hide() { mesh.visible = false; },
    /** A hit of the song that is playing. */
    hit({ kick = 0, snare = 0, hat = 0 }) { const p = Math.max(kick, hat * .22), w = W.uWaves.value, f = W.uForce.value; if (p) { w.set(0, w.x, w.y, w.z); f.set(p, f.x, f.y, f.z); } W.uSnare.value = Math.max(W.uSnare.value, snare);
      if (!held) return; if (kick) { power = Math.max(power, kick); for (let k = 0; k < 4; k++) strike(k % 2 ? 'off' : 'along', k * .4, .75 + kick * .35); } if (snare) for (let k = 0; k < 5; k++) strike('across', null, .7 + snare * .4); if (hat > .3) strike('along', null, .55); },
    tick(dt) { W.uWaves.value.addScalar(dt); W.uSnare.value *= Math.exp(-dt * 7); crackle(dt); },
    /** line: [{ at: [x, y, z], color }] from the artist down. sides: [{ from: [x, y, z], to, color, step }]. */
    show(line, sides, { warm = '#ff8a5c', cool = '#8fb4ff' } = {}) {
      pos = []; nor = []; ink = []; born = []; idx = []; const last = line.length - 1, way = through(line.map(l => V(...l.at))), tone = line.map(l => new THREE.Color(l.color)), wide = .66 * (1 + Math.min(.3, last * .025)), thick = .125 * (1 + Math.min(.4, last * .035)), when = u => .4 + u * .3;
      // Two fixed directions across, square to each other: that is what gives it depth.
      const spot = (u, n) => { const a = u * TURN + n * Math.PI + .6, pinch = Math.min(1, .3 + Math.min(u, last - u) * 2.8); return way(u).add(V(Math.cos(a), 0, Math.sin(a)).multiplyScalar(wide * pinch)); };
      const own = [warm, cool].map(c => new THREE.Color(c)), hue = (u, n) => { const i = Math.min(last - 1, Math.floor(u)); return own[n].clone().lerp(tone[i].clone().lerp(tone[i + 1], u - i), .55); }, FINE = 26, RUNGS = 8; held = { last, spot, way, hue, when, thick }; bolts = [];
      for (const n of [0, 1]) tube(Array.from({ length: last * FINE + 1 }, (_, i) => { const u = i / FINE; return { p: spot(u, n), r: thick, c: hue(u, n), b: when(u), s: u }; }), 10);
      sort = 1; for (let i = 1; i < last * RUNGS; i++) { const u = i / RUNGS, a = spot(u, 0), b = spot(u, 1), mid = a.clone().lerp(b, .5); for (const [end, n] of [[a, 0], [b, 1]]) tube([end, mid].map(p => ({ p, r: thick * .42, c: hue(u, n).multiplyScalar(.8), b: when(u) + .12, s: u })), 7, false); } sort = 0;
      line.forEach((l, i) => bead(way(i === last ? last - 1e-6 : i), thick * 2.1, tone[i], when(i), i));
      for (const { from, to, color, step } of sides) {
        const a = V(...from), b = V(...to), c = new THREE.Color(color), len = a.distanceTo(b); tube(Array.from({ length: 15 }, (_, i) => { const t = i / 14; return { p: a.clone().lerp(b, t).add(V(0, Math.sin(t * Math.PI) * len * .12, 0)), r: thick * (.52 - .24 * t), c, b: when(step) + .3 + t * .4, s: step + t }; }), 7); bead(b, thick * 1.25, c, when(step) + .7, step + 1);
      }
      const g = mesh.geometry = (mesh.geometry.dispose(), new THREE.BufferGeometry()); for (const [k, v, n] of [['position', pos, 3], ['normal', nor, 3], ['aColor', ink, 3], ['aBorn', born, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, n)); g.setIndex(idx); mesh.visible = true;
    },
  };
}
