// The light behind an album or a strand of songs. An album gets drifting light in the colors of its cover, with three kinds of weather picked by what the cover looks like.
// A strand gets silk: broad ribbons in the colors of its genres, turning over slowly behind it.
import { calm, el } from './dom.js';
import { vivid } from './strand.js';

const VERT = 'attribute vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }', FRAG = `precision highp float;
uniform vec2 size; uniform float t, seed, kind, play; uniform vec3 c0, c1, c2, c3; uniform vec2 sun;
float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); }
float fb(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 5; i++) { s += a * n(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.1; a *= .5; } return s; }
/* One ribbon: a wide band that thins to an edge where it turns over, with fine threads running along it. */
vec3 silk(vec2 p, float k, vec3 near, vec3 far){
  float x = p.x * (.62 + k * .11) + k * 2.3 + seed * 9., q = t * (.05 + k * .012), y = sin(x * 1.25 + q) * .15 + sin(x * .53 - q * .8 + k) * .13 + (k - 1.) * .27, turn = sin(x * 1.05 - q * 1.1 + k * 1.7), wide = .025 + .115 * abs(turn), d = (p.y - y) / wide;
  float body = smoothstep(1., .25, abs(d)), edge = exp(-pow((abs(d) - .93) * 9., 2.)), thread = .72 + .28 * n(vec2(d * 26. + k * 9., x * 1.4)), sheen = .5 + .5 * sin(d * 1.6 + turn * 2.4 + x * .8);
  return mix(near, far, .5 + .5 * sin(x * .9 + k)) * (body * thread * (.05 + .34 * sheen * sheen * sheen) + edge * .13 * (.2 + sheen));
}
void main(){
  vec2 uv = gl_FragCoord.xy / size, p = (gl_FragCoord.xy - size * sun) / size.y; float s = seed * 40.; vec3 col = c0 * .10;
  if (kind > 2.5) {
    vec3 sum = silk(p, 0., c1, c1) + silk(p, 1., c2, mix(c2, c1, .35)) + silk(p, 2., c3, mix(c3, c2, .35)); float haze = fb(p * 1.1 + vec2(s, t * .02));
    col = vec3(.0025, .003, .010) + sum * (.34 + play * .26) * (.45 + .55 * smoothstep(.1, .75, uv.x + (.5 - uv.y) * .3)) + mix(c1, c2, uv.x) * haze * haze * .10 * exp(-p.y * p.y * 2.5); col = col / (1. + dot(col, vec3(.3, .55, .15)) * 1.1);
    gl_FragColor = vec4(sqrt(max(col, 0.)) * .82 + (h(gl_FragCoord.xy + t) - .5) / 90., 1.); return;
  }
  if (kind < .5) { // smoke, curling up from the light
    vec2 q = p * 1.5 + vec2(s, -t * .035), w = vec2(fb(q), fb(q + 5.2)); float f = fb(q + w * 2.1 + vec2(t * .02, 0.)), g = fb(q * .7 - w * 1.4 + 9.);
    col += c1 * pow(f, 2.2) * 1.5 + c2 * smoothstep(.42, .85, g) * .55 + c3 * smoothstep(.55, .9, w.y) * .5;
  } else if (kind < 1.5) { // hanging curtains, for cool covers
    float x = p.x * 1.7 + s + fb(vec2(p.x * 1.2 + s, t * .03)) * 1.6, f = fb(vec2(x * 1.3, p.y * .35 - t * .02)), r = pow(n(vec2(x * 7., p.y * .4 + t * .05)), 2.), fall = smoothstep(-.7, .55, p.y + fb(vec2(x, s)) * .5);
    col += mix(c1, c2, f) * (smoothstep(.3, .8, f) * .75 + r * .22) * fall + c3 * smoothstep(.55, .95, fb(vec2(x * .6 + 4., p.y))) * .4;
  } else { // shafts of light from the cover, for bright ones
    float a = atan(p.y, p.x), d = length(p), f = n(vec2(a * 5. + s, t * .06)) * .6 + n(vec2(a * 13. + s, -t * .05)) * .4;
    col += mix(c1, c2, smoothstep(.1, 1.5, d)) * smoothstep(.32, .95, f) * .75 * exp(-d * .55) + c3 * pow(fb(p * 1.3 + s), 2.) * .55;
  }
  col += c1 * exp(-dot(p, p) * 3.2) * (.34 + play * .1);
  vec2 g = gl_FragCoord.xy / 14., k = floor(g); float star = step(.86, h(k + seed)) * exp(-pow(length(g - k - .25 - .5 * vec2(h(k + 3.), h(k + 9.))) * 14., 2.) * 1.1); col += star * h(k + 5.) * .8 * smoothstep(.45, 1., uv.y);
  col *= mix(.55, 1., smoothstep(0., .45, uv.y)); col = col / (1. + dot(col, vec3(.3, .55, .15)) * 1.1);
  gl_FragColor = vec4(col + (h(gl_FragCoord.xy + t) - .5) / 90., 1.);
}`;
const rgb = c => [1, 3, 5].map(i => (parseInt(c.slice(i, i + 2), 16) / 255) ** 1.5);

/** show(look, seed): look is what palette() in album.js gives, or { silk: true, dark, colors }. place(x, y): where the light comes from, 0 to 1 across the screen. */
export function createAura() {
  const canvas = el('canvas', { className: 'aura' }); canvas.setAttribute('aria-hidden', 'true'); const none = { canvas, show() { canvas.classList.add('on'); }, hide() { canvas.classList.remove('on'); }, place() {}, playing() {} };
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false }); if (!gl) return none; const make = (type, text) => { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); return s; }, prog = gl.createProgram();
  gl.attachShader(prog, make(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, make(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.error(gl.getProgramInfoLog(prog)); return none; }
  gl.useProgram(prog); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const at = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
  const u = name => gl.getUniformLocation(prog, name), U = Object.fromEntries(['size', 't', 'seed', 'kind', 'play', 'c0', 'c1', 'c2', 'c3', 'sun'].map(k => [k, u(k)])); let on = false, raf = 0, last = 0, t = 20, sun = [.2, .6], play = 0, want = 0, gone = 0;
  function frame(ms) {
    raf = 0; if (!on) return; if (ms - last < 32 && !calm) return void (raf = requestAnimationFrame(frame)); const dt = Math.min(.1, (ms - last) / 1000); last = ms; t += dt * (.6 + play); play += (want - play) * Math.min(1, dt * 1.5);
    const w = Math.round(innerWidth * .5), hh = Math.round(innerHeight * .5); if (canvas.width !== w || canvas.height !== hh) { canvas.width = w; canvas.height = hh; } gl.viewport(0, 0, w, hh); gl.uniform2f(U.size, w, hh); gl.uniform1f(U.t, t); gl.uniform1f(U.play, play); gl.uniform2f(U.sun, ...sun); gl.drawArrays(gl.TRIANGLES, 0, 3); if (!calm) raf = requestAnimationFrame(frame);
  }
  const wake = () => { if (!raf) raf = requestAnimationFrame(frame); }; addEventListener('resize', () => { if (on) wake(); });
  return {
    canvas, place(x, y) { sun = [x, 1 - y]; if (on && calm) wake(); }, playing(yes) { want = yes ? 1 : 0; },
    show(look, seed) { clearTimeout(gone); const c = look.colors.map(x => vivid(x, .8, .42, .56)); gl.uniform1f(U.seed, seed); gl.uniform1f(U.kind, look.silk ? 3 : look.light > .56 ? 2 : look.cool ? 1 : 0); [look.dark, c[0], c[1] ?? c[0], c[2] ?? c[1] ?? c[0]].forEach((x, i) => gl.uniform3f(U['c' + i], ...rgb(x))); on = true; wake(); canvas.classList.add('on'); },
    hide() { canvas.classList.remove('on'); clearTimeout(gone); gone = setTimeout(() => { on = false; }, 900); },
  };
}
