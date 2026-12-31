// The solid body of a bloodline: two strands wound around each other, rungs between them, a bead for every artist and a branch out to everyone else who fed in.
// It has real width in every direction, so it looks the same from the side as from the front.
import * as THREE from './vendor/three.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), TURN = Math.PI * 2, UP = V(0, 1, 0);
const look = {
  vertexShader: /* glsl */`attribute vec3 aColor; attribute vec2 aBorn; varying vec3 vN, vE, vC; varying vec2 vB;
  void main(){ vec4 v = viewMatrix * vec4(position, 1.); vE = -v.xyz; vN = (viewMatrix * vec4(normal, 0.)).xyz; vC = aColor; vB = aBorn; gl_Position = projectionMatrix * v; }`,
  fragmentShader: /* glsl */`uniform float uAge, uTime; varying vec3 vN, vE, vC; varying vec2 vB;
  void main(){
    float age = uAge - vB.x; if (age < 0.) discard;
    vec3 n = normalize(vN), e = normalize(vE), key = normalize(vec3(-.55, .75, .6)); float day = dot(n, key) * .5 + .5, shine = pow(max(0., dot(n, normalize(key + e))), 38.), rim = pow(1. - max(0., dot(n, e)), 3.);
    // A soft pulse climbs from the oldest influence up to the artist.
    float run = exp(-abs(fract(vB.y * .11 + uTime * .1) - .5) * 26.);
    vec3 c = vC * (.07 + .62 * day * day) + vec3(.3, .42, .8) * rim * .16 + vec3(1.) * shine * .3; c += vC * (run * .3 + exp(-age * 5.) * .5);
    gl_FragColor = vec4(c, 1.);
  }`,
};

/** A smooth way through the points, so the strand bends past each artist instead of turning a corner. */
function through(points) {
  const at = i => points[Math.max(0, Math.min(points.length - 1, i))];
  return u => { const i = Math.min(points.length - 2, Math.floor(u)), t = u - i, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)], mix = k => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3); return V(mix('x'), mix('y'), mix('z')); };
}

export function createSpine(uniforms) {
  const mesh = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial({ ...look, uniforms, transparent: true, depthTest: true, depthWrite: true })); mesh.frustumCulled = false; mesh.visible = false;
  let pos, nor, ink, born, idx;
  /** A tube along places, each { p, r, c, b, s }: where, how thick, its colour, when it appears and how far down the line it is. */
  function tube(places, sides, closed = true) {
    const first = pos.length / 3, last = places.length - 1; let side = null;
    places.forEach(({ p, r, c, b, s }, i) => {
      const way = places[Math.min(last, i + 1)].p.clone().sub(places[Math.max(0, i - 1)].p).normalize(); side ??= V().crossVectors(way, Math.abs(way.y) > .9 ? V(1, 0, 0) : UP); side.addScaledVector(way, -side.dot(way)).normalize(); const up = V().crossVectors(way, side);
      for (let k = 0; k < sides; k++) { const a = k / sides * TURN, n = side.clone().multiplyScalar(Math.cos(a)).addScaledVector(up, Math.sin(a)); pos.push(p.x + n.x * r, p.y + n.y * r, p.z + n.z * r); nor.push(n.x, n.y, n.z); ink.push(c.r, c.g, c.b); born.push(b, s); if (i < last) { const q = first + i * sides, m = (k + 1) % sides; idx.push(q + k, q + m, q + sides + k, q + m, q + sides + m, q + sides + k); } }
    });
    if (closed) for (const [i, o] of [[0, -1], [last, 1]]) { const { p, r, c, b, s } = places[i], way = places[Math.min(last, i + 1)].p.clone().sub(places[Math.max(0, i - 1)].p).normalize().multiplyScalar(o), tip = pos.length / 3; pos.push(p.x + way.x * r * .7, p.y + way.y * r * .7, p.z + way.z * r * .7); nor.push(way.x, way.y, way.z); ink.push(c.r, c.g, c.b); born.push(b, s); for (let k = 0; k < sides; k++) idx.push(first + i * sides + k, first + i * sides + (k + 1) % sides, tip); }
  }
  const ball = new THREE.SphereGeometry(1, 16, 12);
  function bead(p, r, c, b, s) { const first = pos.length / 3, q = ball.attributes.position; for (let i = 0; i < q.count; i++) { const n = V().fromBufferAttribute(q, i); pos.push(p.x + n.x * r, p.y + n.y * r, p.z + n.z * r); nor.push(n.x, n.y, n.z); ink.push(c.r, c.g, c.b); born.push(b, s); } for (const i of ball.index.array) idx.push(first + i); }

  return {
    mesh, hide() { mesh.visible = false; },
    /** line: [{ at: [x, y, z], color }] from the artist down. sides: [{ from: [x, y, z], to, color, step }]. */
    show(line, sides, { warm = '#ff8a5c', cool = '#8fb4ff' } = {}) {
      pos = []; nor = []; ink = []; born = []; idx = []; const last = line.length - 1, way = through(line.map(l => V(...l.at))), tone = line.map(l => new THREE.Color(l.color)), wide = .66 * (1 + Math.min(.3, last * .025)), thick = .125 * (1 + Math.min(.4, last * .035)), when = u => .4 + u * .3;
      // Two fixed directions across, square to each other: that is what gives it depth.
      const spot = (u, n) => { const a = u * TURN + n * Math.PI + .6, pinch = Math.min(1, .3 + Math.min(u, last - u) * 2.8); return way(u).add(V(Math.cos(a), 0, Math.sin(a)).multiplyScalar(wide * pinch)); };
      const own = [warm, cool].map(c => new THREE.Color(c)), hue = (u, n) => { const i = Math.min(last - 1, Math.floor(u)); return own[n].clone().lerp(tone[i].clone().lerp(tone[i + 1], u - i), .55); }, FINE = 26, RUNGS = 8;
      for (const n of [0, 1]) tube(Array.from({ length: last * FINE + 1 }, (_, i) => { const u = i / FINE; return { p: spot(u, n), r: thick, c: hue(u, n), b: when(u), s: u }; }), 10);
      for (let i = 1; i < last * RUNGS; i++) { const u = i / RUNGS, a = spot(u, 0), b = spot(u, 1), mid = a.clone().lerp(b, .5); for (const [end, n] of [[a, 0], [b, 1]]) tube([end, mid].map(p => ({ p, r: thick * .42, c: hue(u, n).multiplyScalar(.8), b: when(u) + .12, s: u })), 7, false); }
      line.forEach((l, i) => bead(way(i === last ? last - 1e-6 : i), thick * 2.1, tone[i], when(i), i));
      for (const { from, to, color, step } of sides) {
        const a = V(...from), b = V(...to), c = new THREE.Color(color), len = a.distanceTo(b); tube(Array.from({ length: 15 }, (_, i) => { const t = i / 14; return { p: a.clone().lerp(b, t).add(V(0, Math.sin(t * Math.PI) * len * .12, 0)), r: thick * (.52 - .24 * t), c, b: when(step) + .3 + t * .4, s: step + t }; }), 7); bead(b, thick * 1.25, c, when(step) + .7, step + 1);
      }
      const g = mesh.geometry = (mesh.geometry.dispose(), new THREE.BufferGeometry()); for (const [k, v, n] of [['position', pos, 3], ['normal', nor, 3], ['aColor', ink, 3], ['aBorn', born, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, n)); g.setIndex(idx); mesh.visible = true;
    },
  };
}
