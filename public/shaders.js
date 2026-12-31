// GLSL for the 3D world. Curves live in a texture so cables, fibres and sparks all follow the same line.
const NOISE = /* glsl */`
float hash(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z); }
float fbm(vec3 p){ float v = 0., a = .5; for (int i = 0; i < 4; i++) { v += a * noise(p); p = p * 2.03 + 7.1; a *= .5; } return v; }`;

// Studio lighting without an environment map: a cold key above, embers below, one hard strip.
const LIGHT = /* glsl */`
uniform vec2 uFog; uniform vec3 uFogColor;
vec3 env(vec3 d){
  vec3 c = mix(vec3(.10,.028,.02), vec3(.02,.03,.09), d.y * .5 + .5);
  c += vec3(.62,.68,1.) * pow(max(dot(d, normalize(vec3(-.35,.8,.45))), 0.), 26.) * 2.2;
  c += vec3(1.,.34,.14) * pow(max(dot(d, normalize(vec3(.5,-.85,.25))), 0.), 9.) * .42;
  c += vec3(.4,.46,.8) * smoothstep(.07, 0., abs(d.y - .22)) * .4;
  return c;
}
vec3 fog(vec3 c, float dist){ return mix(c, uFogColor, smoothstep(uFog.x, uFog.y, dist) * .82); }`;

const CURVE = /* glsl */`
uniform sampler2D uCurve, uMeta;
vec3 along(int row, float s){
  float x = clamp(s, 0., 1.) * float(SAMPLES - 1); int i = int(min(floor(x), float(SAMPLES - 2)));
  return mix(texelFetch(uCurve, ivec2(i, row), 0).xyz, texelFetch(uCurve, ivec2(i + 1, row), 0).xyz, x - float(i));
}`;

export const cable = {
  vertexShader: CURVE + /* glsl */`
  attribute vec2 aWhich; uniform float uTime, uKick;
  varying vec3 vN, vW, vA, vB; varying float vT, vLayer, vFlow, vSeed, vLen;
  void main(){
    int row = int(aWhich.x + .5); float t = position.x, ang = position.y, h = 1. / float(SAMPLES - 1);
    vec4 m0 = texelFetch(uMeta, ivec2(0, row), 0), m1 = texelFetch(uMeta, ivec2(1, row), 0);
    vA = m0.rgb; vB = m1.rgb; vFlow = m1.a; vT = t; vLayer = aWhich.y; vSeed = fract(float(row) * .618);
    vec3 c = along(row, t), T = along(row, t + h) - along(row, t - h);
    vLen = length(along(row, 1.) - along(row, 0.));
    T = length(T) > 1e-5 ? normalize(T) : vec3(0,1,0);
    vec3 S = normalize(cross(T, vec3(.02,0,1))), U = cross(S, T);
    float R = m0.a * (1. + uKick * .22), swell = sqrt(max(0., sin(3.14159 * t)));
    if (aWhich.y > .5) {
      float a = aWhich.y * 1.2566 + t * (5. + vSeed * 4.) + uTime * .25;
      float off = R * (1.7 + .9 * sin(t * 9. + aWhich.y * 2.1 + uTime * .7) + uKick * 1.4) * swell;
      c += (S * cos(a) + U * sin(a)) * off; R *= .13;
    }
    vN = S * cos(ang) + U * sin(ang);
    vec4 w = modelMatrix * vec4(c + vN * R, 1.); vW = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }`,
  fragmentShader: LIGHT + /* glsl */`
  uniform float uTime, uKick, uSnare;
  varying vec3 vN, vW, vA, vB; varying float vT, vLayer, vFlow, vSeed, vLen;
  void main(){
    vec3 V = normalize(cameraPosition - vW), N = normalize(vN), col = mix(vA, vB, smoothstep(0., 1., vT));
    float nv = max(dot(N, V), 0.), rim = pow(1. - nv, 2.4);
    float p = fract(vT * vLen * .22 - vFlow * uTime * .16 + vSeed), band = exp(-pow((p - .5) * 13., 2.));
    vec3 c;
    if (vLayer > .5) c = col * (.38 + band * 2.6 + uSnare * .5);
    else {
      float ribs = smoothstep(.82, .95, abs(sin(vT * vLen * 17.)));
      c = env(reflect(-V, N)) * (.75 - ribs * .55) + col * (.035 + rim * .75);
      c += col * band * (.9 + 1.5 * nv) * (1.2 + uKick * 1.6) + col * ribs * .12;
    }
    gl_FragColor = vec4(fog(c, distance(cameraPosition, vW)), 1.);
  }`,
};

export const backdrop = {
  vertexShader: /* glsl */`varying vec2 vU; void main(){ vU = uv; gl_Position = vec4(position.xy, 1., 1.); }`,
  fragmentShader: /* glsl */`uniform sampler2D uSky; varying vec2 vU; void main(){ gl_FragColor = vec4(texture2D(uSky, vU).rgb, 1.); }`,
};

export const sparks = {
  vertexShader: CURVE + NOISE + /* glsl */`
  attribute vec4 aSpark; uniform float uTime, uKick, uScale, uLeast; varying vec3 vC; varying float vA;
  void main(){
    int row = int(aSpark.x + .5);
    vec4 m0 = texelFetch(uMeta, ivec2(0, row), 0), m1 = texelFetch(uMeta, ivec2(1, row), 0);
    float t = fract(aSpark.y + m1.a * uTime * (.02 + aSpark.w * .05));
    vec3 c = along(row, t), q = vec3(aSpark.y * 91., aSpark.z * 57., uTime * .16);
    vec3 drift = vec3(noise(q), noise(q + 19.), noise(q + 41.)) - .5;
    c += drift * (.35 + aSpark.z * aSpark.z * 2.1) * (1. + uKick * .5);
    vC = mix(m0.rgb, m1.rgb, t); vA = step(.001, m0.a) * smoothstep(0., .1, t) * smoothstep(1., .9, t) * (.35 + .65 * aSpark.w);
    vec4 v = modelViewMatrix * vec4(c, 1.); gl_Position = projectionMatrix * v;
    float big = uScale * (.018 + .045 * aSpark.w * aSpark.w) / -v.z; gl_PointSize = max(big, uLeast); vA *= min(1., big / gl_PointSize);
  }`,
  fragmentShader: /* glsl */`
  varying vec3 vC; varying float vA;
  void main(){ float d = length(gl_PointCoord - .5) * 2.; float a = smoothstep(1., 0., d); gl_FragColor = vec4(vC * 1.5 * a * a * vA, 1.); }`,
};

export const plates = {
  vertexShader: /* glsl */`
  attribute vec3 aMid; attribute float aFace, aInner, aOpen, aSeed; uniform float uTime, uKick;
  varying vec3 vN, vW, vC; varying float vInner;
  vec3 turn(vec3 v, vec3 k, float a){ return v * cos(a) + cross(k, v) * sin(a) + k * dot(k, v) * (1. - cos(a)); }
  void main(){
    vec3 dir = normalize(aMid); float ph = aFace * 6.283 + aSeed * 9.;
    float gap = .1 + .07 * sin(uTime * .8 + ph) + aOpen * (.35 + .3 * fract(aFace * 7.3)) + uKick * .22 * fract(aFace * 3.7);
    float a = (.12 * sin(uTime * .5 + ph * 2.) + aOpen * .7 * sin(ph));
    vec3 q = aMid + turn(position - aMid, dir, a) + dir * gap;
    vec4 w = modelMatrix * instanceMatrix * vec4(q, 1.); vW = w.xyz; vInner = aInner; vC = instanceColor;
    vN = normalize(mat3(instanceMatrix) * turn(normal, dir, a));
    gl_Position = projectionMatrix * viewMatrix * w;
  }`,
  fragmentShader: LIGHT + /* glsl */`
  varying vec3 vN, vW, vC; varying float vInner; uniform float uKick;
  void main(){
    vec3 V = normalize(cameraPosition - vW), N = normalize(vN); if (!gl_FrontFacing) N = -N;
    float rim = pow(1. - max(dot(N, V), 0.), 3.);
    vec3 c = env(reflect(-V, N)) * 1.25 + vC * (.05 + rim * .55) + vC * vInner * vInner * (1.5 + uKick * 2.);
    gl_FragColor = vec4(fog(c, distance(cameraPosition, vW)), 1.);
  }`,
};

export const core = {
  vertexShader: /* glsl */`
  attribute float aOpen, aSeed; varying vec3 vN, vW, vC, vP; varying float vOpen;
  void main(){ vP = position * 2. + aSeed * 40.; vC = instanceColor; vOpen = aOpen; vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.); vW = w.xyz;
    vN = normalize(mat3(instanceMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: NOISE + LIGHT + /* glsl */`
  uniform float uTime, uKick; varying vec3 vN, vW, vC, vP; varying float vOpen;
  void main(){
    float nv = max(dot(normalize(vN), normalize(cameraPosition - vW)), 0.), n = fbm(vP + vec3(0, uTime * .4, 0));
    vec3 c = vC * (.5 + 2.6 * n * n + uKick * 1.1 + vOpen) + vec3(1.) * pow(nv, 5.) * n * .7;
    gl_FragColor = vec4(fog(c, distance(cameraPosition, vW)), 1.);
  }`,
};

// The selected genre: a glass orb with weather inside it.
export const orb = {
  vertexShader: /* glsl */`
  varying vec3 vP, vEye, vW, vN;
  void main(){ vP = position; vEye = (inverse(modelMatrix) * vec4(cameraPosition, 1.)).xyz; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz;
    vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: NOISE + LIGHT + /* glsl */`
  uniform float uTime, uKick, uSnare; uniform vec3 uColor, uUnder; varying vec3 vP, vEye, vW, vN;
  void main(){
    vec3 rd = normalize(vP - vEye), p = vP; float chord = -2. * dot(vP, rd), stepLen = chord / float(STEPS), clear = 1.;
    vec3 sum = vec3(0.), bolt = .55 * vec3(sin(uTime * .7), .4 * sin(uTime * 1.1), cos(uTime * .5));
    p += rd * stepLen * hash(vec3(gl_FragCoord.xy, 1.));
    for (int i = 0; i < STEPS; i++) {
      float r = length(p), swirl = r * 2.4 - uTime * .22; vec3 q = p; q.xz = mat2(cos(swirl), -sin(swirl), sin(swirl), cos(swirl)) * q.xz;
      float d = smoothstep(.47, .72, fbm(q * 3.1 + vec3(0., -uTime * .1, 4.))) * smoothstep(1., .75, r);
      float up = p.y * .5 + .5;
      vec3 lit = mix(uUnder * .42, uColor * .62, smoothstep(.1, .95, up)) * (.35 + .65 * smoothstep(-.9, .5, dot(p, vec3(-.35,.8,.45))));
      lit += (vec3(.75,.8,1.) * (.35 + uSnare * 4.) + uColor * uKick * 1.6) * exp(-7. * dot(p - bolt, p - bolt));
      float a = 1. - exp(-d * stepLen * 7.); sum += clear * a * lit; clear *= 1. - a; p += rd * stepLen;
    }
    vec3 V = -normalize(vW - cameraPosition), N = normalize(vN); float f = pow(1. - max(dot(N, V), 0.), 3.);
    vec3 c = sum * 1.1 + env(reflect(-V, N)) * (.3 + f) + uColor * f * (.75 + uKick);
    gl_FragColor = vec4(c, 1.);
  }`,
};

export const ring = {
  vertexShader: /* glsl */`
  attribute float aSeed; varying vec2 vU; varying vec3 vC, vW; varying float vS;
  void main(){ vU = uv; vC = instanceColor; vS = aSeed; vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: /* glsl */`
  uniform float uTime, uKick; varying vec2 vU; varying vec3 vC, vW; varying float vS;
  void main(){
    float a = fract(vU.x + vS), arcs = smoothstep(.02, .05, abs(fract(a * (2. + floor(vS * 4.))) - .5)) ;
    float comet = pow(fract(a - uTime * (.08 + vS * .1)), 10.);
    gl_FragColor = vec4(vC * (arcs * .28 + comet * 2.4 + uKick * .35), 1.);
  }`,
};

export const clouds = {
  vertexShader: /* glsl */`
  attribute vec4 aPuff; attribute vec2 aKind; uniform float uFlow, uLoft, uBass, uSnare; uniform vec2 uTone, uBolt; uniform vec3 uEnv; uniform vec4 uBeats; varying vec2 vU; varying float vHit, vA, vGlow, vY, vD, vNote, vBolt;
  void main(){
    float a = uFlow * .012 * aKind.x; vec3 c = aPuff.xyz; c.xz = mat2(cos(a), -sin(a), sin(a), cos(a)) * c.xz; c.y += .12 * sin(uFlow * .4 + aKind.y * 20.);
    // Each kick rolls outward through the clouds.
    vec4 away = vec4(length(c.xz)) - uBeats * 20.; vec4 e = exp(-away * away / 7.) * exp(-uBeats * 1.1); vHit = e.x + e.y + e.z + e.w; c.y += vHit * 1.1;
    // Every cloud has its own note: the tune lifts and lights the ones near its pitch.
    float off = aKind.y - uTone.x; vNote = uTone.y * exp(-off * off * 22.); c.y += vNote * .75;
    // A snare lights one patch of sky, somewhere new each time.
    vec2 b = c.xz - uBolt; vBolt = uSnare * exp(-dot(b, b) * .045);
    vec4 v = viewMatrix * vec4(c + uEnv, 1.); float r = aKind.y * 6.283 + uFlow * .02 * aKind.x; vec2 q = mat2(cos(r), -sin(r), sin(r), cos(r)) * position.xy;
    // Low notes swell the whole bank for as long as they are held.
    vU = (position.xy + .5) * .5 + vec2(step(.5, fract(aKind.y * 2.)), step(.5, aKind.y)) * .5; vY = q.y; v.xy += q * aPuff.w * vec2(1.25, uLoft) * (1. + uBass * .16);
    vD = -v.z; vA = smoothstep(5., 15., vD) * smoothstep(24., 9., length(c.xz)); vGlow = exp(-dot(c.xz, c.xz) * .022); gl_Position = projectionMatrix * v;
  }`,
  fragmentShader: /* glsl */`
  uniform sampler2D uMap; uniform float uAmount, uKick, uBass, uHat; uniform vec3 uMoonTint, uLit, uUnder; varying vec2 vU; varying float vA, vGlow, vY, vD, vHit, vNote, vBolt;
  void main(){
    float d = texture2D(uMap, vU).r, top = smoothstep(-.3, .3, vY); vec3 cold = uLit, c = mix(uUnder * (.13 + uBass * .22) + vec3(.012,.01,.03), cold, smoothstep(-.32, .3, vY + (d - .4) * .35));
    c += uMoonTint * (vGlow * (.22 + uKick * .35) + (min(vHit, 1.2) * .34 + vNote * .3 + uHat * .04) * top) + vec3(.6,.68,1.) * vBolt * .75;
    gl_FragColor = vec4(c, d * vA * uAmount);
  }`,
};

export const sky = {
  vertexShader: /* glsl */`varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }`,
  fragmentShader: NOISE + /* glsl */`
  uniform float uTime, uFlow, uBass, uKick, uAurora, uShafts, uSize, uBands, uRing, uMoons, uTilt, uSeed; uniform vec3 uMoon, uColor, uUnder, uTop, uLow, uHaze, uMoonTint; uniform vec2 uTone; varying vec3 vD;
  void main(){
    vec3 d = normalize(vD); float h = d.y;
    vec3 c = mix(uLow, uTop, smoothstep(-.35, .3, h)) + uHaze * exp(-max(h, 0.) * 7.5) * smoothstep(-.30, 0., h);
    float n = fbm(d * 2.3 + vec3(uTime * .006, 0., 3.)), m = fbm(d * 5. + n * 2.);
    c += mix(uColor, uMoonTint, .7) * .075 * smoothstep(.42, .8, n) * m * smoothstep(-.3, .35, h) + uUnder * .045 * smoothstep(.5, .85, m) * smoothstep(.05, -.5, h);
    vec3 g = floor(d * 190.); float s = hash(g); c += vec3(.8,.85,1.) * step(.9975, s) * smoothstep(.55, .1, length(fract(d * 190.) - .5)) * (.35 + .5 * sin(uTime + s * 900.)) * smoothstep(-.2, .2, h);
    if (uAurora > .01) {
      float az = atan(d.z, d.x), a = 0.;
      for (int i = 0; i < 3; i++) { float k = float(i), fold = noise(vec3(cos(az) * 3. + k * 7., sin(az) * 3., uFlow * .12 + k)) * .34 + .1 + k * .1, v = h - fold;
        float ray = .35 + .65 * noise(vec3(cos(az) * 38., sin(az) * 38. + k * 9., uFlow * .4)); a += smoothstep(-.012, .012, v) * exp(-max(v, 0.) * (7. + k * 3.)) * ray * (.55 + .45 * noise(vec3(cos(az) * 2., sin(az) * 2., uFlow * .18 + k * 5.))); }
      c += uAurora * a * mix(vec3(.02,.30,.21), vec3(.10,.10,.34), smoothstep(.12, .6, h)) * (.55 + uKick * .3 + uBass * .3 + uTone.y * .35 * smoothstep(.35, 0., abs(h - .12 - uTone.x * .45)));
    }
    vec3 side = normalize(cross(uMoon, vec3(0,1,0))), top = cross(side, uMoon); vec2 q = vec2(dot(d, side), dot(d, top)) / uSize; float r = length(q), face = step(0., dot(d, uMoon));
    float ang = atan(q.y, q.x), lit = .28 + .72 * smoothstep(-.4, 1., dot(q / max(r, .001), normalize(vec2(-.5, .85))));
    float ray = .6 + .8 * noise(vec3(cos(ang) * 3., sin(ang) * 3., uTime * .05));
    c *= mix(1., smoothstep(.97, 1.01, r), face);
    c += face * (uMoonTint * exp(-abs(r - 1.005) * 95.) * 2.1 * lit + uMoonTint * step(1., r) * exp(-(r - 1.) * 3.6) * .17 * ray * lit * (1. + uKick * .7));
    if (face > .5) {
      vec2 t = mat2(cos(uTilt), -sin(uTilt), sin(uTilt), cos(uTilt)) * q; vec3 L = normalize(vec3(-.55, .8, .12));
      if (uBands > .01 && r < 1.) {
        // Storm bands on the lit edge of the planet, fading into its night side.
        vec3 n = vec3(q, sqrt(max(0., 1. - r * r))); float warp = fbm(vec3(t * 3., uSeed + uTime * .015)), belt = fbm(vec3(t.x * .7 + uTime * .012, t.y * 6. + warp * 1.9, uSeed * 3.));
        c += uBands * mix(uMoonTint, uMoonTint * uMoonTint, belt) * (.12 + 1.25 * smoothstep(.28, .72, belt)) * pow(max(dot(n, L), 0.), 1.5) * smoothstep(1., .985, r) * .40;
      }
      if (uRing > .01) {
        vec2 e = vec2(t.x, t.y / .2); float k = length(e), grain = .25 + .75 * noise(vec3(k * 17., uSeed, 2.));
        float band = smoothstep(1.32, 1.4, k) * smoothstep(2.35, 2.1, k) * (1. - .85 * smoothstep(.05, .0, abs(k - 1.82) - .02));
        c += uRing * uMoonTint * band * grain * (r < 1. && t.y > 0. ? 0. : 1.) * (.10 + .30 * lit);
      }
      if (uMoons > .01) for (int i = 0; i < 2; i++) {
        float k = float(i), a = 2.5 + uSeed * .35 + k * 2.2 + uTime * .004, big = .10 + .06 * fract(uSeed * 1.7 + k * .4); vec2 m = (q - vec2(cos(a), sin(a) * .55 + .25) * (1.55 + .5 * k)) / big; float l = length(m);
        if (l < 1.) c = mix(c, uMoonTint * (.02 + .75 * pow(max(dot(vec3(m, sqrt(1. - l * l)), L), 0.), 1.2)) * (.55 + .6 * fbm(vec3(m * 2.5, k + uSeed))), uMoons * smoothstep(1., .94, l));
      }
    }
    float beam = pow(noise(vec3(cos(ang) * 6., sin(ang) * 6., uTime * .03)), 3.) * exp(-max(r - 1., 0.) * .55) * step(1., r);
    c += face * uShafts * uMoonTint * (beam * .20 + exp(-abs(r - 1.34) * 60.) * .35 * lit);
    gl_FragColor = vec4(c, 1.);
  }`,
};

export const dust = {
  vertexShader: /* glsl */`
  attribute float aSeed; uniform float uTime, uScale, uLeast; uniform vec3 uShift; varying float vA; varying float vS;
  void main(){
    vec3 p = position + uShift + vec3(sin(uTime * .05 + aSeed * 40.), uTime * (.03 + aSeed * .05), cos(uTime * .04 + aSeed * 60.));
    p = mod(p + vec3(18.,14.,18.), vec3(36.,28.,36.)) - vec3(18.,14.,18.);
    vec4 v = viewMatrix * vec4(p, 1.); float near = smoothstep(14., 3., -v.z); vS = aSeed;
    gl_PointSize = min(90., uScale * (.012 + .02 * aSeed + near * .09) / max(.5, -v.z)); float big = gl_PointSize; gl_PointSize = max(big, uLeast); vA = min(1., big / gl_PointSize) * mix(.5, .07, near) * smoothstep(.4, 2., -v.z); gl_Position = projectionMatrix * v;
  }`,
  fragmentShader: /* glsl */`
  uniform vec3 uMoonTint, uUnder; varying float vA, vS;
  void main(){ float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(mix(vec3(.6,.66,1.), mix(uMoonTint, uUnder, step(.6, vS)), .75) * smoothstep(1., .55, d) * vA, 1.); }`,
};

export const grade = {
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uKick: { value: 0 }, uGrain: { value: .028 } },
  vertexShader: /* glsl */`varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
  fragmentShader: /* glsl */`
  uniform sampler2D tDiffuse; uniform float uTime, uKick, uGrain; varying vec2 vU;
  void main(){
    vec2 q = vU - .5; float e = dot(q, q); vec2 o = q * e * (.012 + uKick * .012);
    vec3 c = vec3(texture2D(tDiffuse, vU + o).r, texture2D(tDiffuse, vU).g, texture2D(tDiffuse, vU - o).b);
    c *= 1. - e * .75; c += (fract(sin(dot(gl_FragCoord.xy + fract(uTime) * 61., vec2(12.9898, 78.233))) * 43758.5453) - .5) * uGrain;
    gl_FragColor = vec4(c, 1.);
  }`,
};
