// Offline renderer for the home page scenery. Runs inside Chrome (see render.mjs); never shipped.
// World units are kilometres: +x right, +y up, +z away from the camera.

const COMMON = /* glsl */ `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
const vec2 MTN = vec2(1.95, 12.0);
const float CAM_Y = 1.02;

float hash(vec2 p) {
  uvec2 q = uvec2(ivec2(floor(p))) * uvec2(1597334673u, 3812015801u);
  uint n = (q.x ^ q.y) * 1597334673u;
  n ^= n >> 15; n *= 2246822519u; n ^= n >> 13;
  return float(n) * (1.0 / 4294967295.0);
}
// Value noise with analytic derivatives.
vec3 noised(vec2 x) {
  vec2 i = floor(x), f = fract(x);
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  vec2 du = 30.0 * f * f * (f * (f - 2.0) + 1.0);
  float a = hash(i), b = hash(i + vec2(1, 0)), c = hash(i + vec2(0, 1)), d = hash(i + vec2(1, 1));
  float k1 = b - a, k2 = c - a, k4 = a - b - c + d;
  return vec3(a + k1 * u.x + k2 * u.y + k4 * u.x * u.y, du * vec2(k1 + k4 * u.y, k2 + k4 * u.x));
}
float vnoise(vec2 x) { return noised(x).x; }
const mat2 ROT = mat2(0.8, -0.6, 0.6, 0.8);
float fbm(vec2 p, int oct) {
  float a = 0.5, s = 0.0;
  for (int i = 0; i < oct; i++) { s += a * vnoise(p); p = ROT * p * 2.03 + 17.3; a *= 0.5; }
  return s;
}
float eroded(vec2 p, int oct) {
  float a = 0.0, b = 1.0; vec2 d = vec2(0.0);
  for (int i = 0; i < oct; i++) {
    vec3 n = noised(p);
    d += n.yz;
    a += b * n.x / (1.0 + dot(d, d));
    b *= 0.5;
    p = ROT * p * 2.0;
  }
  return a;
}
float ridged(vec2 p, int oct) {
  float a = 0.5, s = 0.0, w = 1.0;
  for (int i = 0; i < oct; i++) {
    float n = 1.0 - abs(2.0 * vnoise(p) - 1.0);
    n *= n * w; w = clamp(n * 1.6, 0.0, 1.0);
    s += a * n; a *= 0.5; p = ROT * p * 2.1 + 9.1;
  }
  return s;
}

// Mount Hood's real elevation. uDemView turns picture coordinates (km from the summit, right and
// away) into east and north.
uniform sampler2D uDem;
uniform mat2 uDemView;
const float DEM_KM = 28.0;
const float DATUM = 0.53; // subtracted so the viewer's ridge sits at CAM_Y

// Cubic B-spline through four bilinear taps: the 14 m samples must not show as facets.
float demAt(vec2 uv) {
  vec2 size = vec2(textureSize(uDem, 0));
  vec2 st = uv * size - 0.5, i = floor(st), f = st - i;
  vec2 w0 = (1.0 - f) * (1.0 - f) * (1.0 - f) / 6.0;
  vec2 w1 = (4.0 - 6.0 * f * f + 3.0 * f * f * f) / 6.0;
  vec2 w3 = f * f * f / 6.0;
  vec2 w2 = 1.0 - w0 - w1 - w3;
  vec2 g0 = w0 + w1, g1 = w2 + w3;
  vec2 a = (i - 0.5 + w1 / g0) / size, b = (i + 1.5 + w3 / g1) / size;
  return g0.y * (g0.x * textureLod(uDem, a, 0.0).r + g1.x * textureLod(uDem, vec2(b.x, a.y), 0.0).r)
    + g1.y * (g0.x * textureLod(uDem, vec2(a.x, b.y), 0.0).r + g1.x * textureLod(uDem, b, 0.0).r);
}

float terrain(vec2 p, int oct) {
  vec2 en = uDemView * (p - MTN);
  vec2 uv = vec2(en.x, -en.y) / DEM_KM + 0.5;
  float h = demAt(clamp(uv, 0.002, 0.998)) * 0.001 - DATUM;
  // Past the edge of the survey, settle into low hills.
  vec2 edge = abs(uv - 0.5);
  h = mix(h, 0.25 + 0.5 * eroded(p * 0.42, 6), smoothstep(0.44, 0.497, max(edge.x, edge.y)));
  // Rock texture finer than the survey can see; strongest on the open upper mountain.
  float bare = smoothstep(1.15, 1.75, h);
  if (oct > 6) h += mix(0.010, 0.040, bare) * (eroded(p * 6.5 + 11.0, oct - 3) - 0.55);
  // The ridge the viewer stands on, falling away into the valley.
  float fg = CAM_Y - 0.020 - 0.21 * max(p.y, 0.0) - 0.02 * p.y * p.y + 0.5 * min(p.y, 0.0)
    + 0.035 * (fbm(p * 7.0, 5) - 0.5) * smoothstep(0.0, 0.5, p.y)
    + 0.030 * smoothstep(0.05, 0.16, abs(p.x - 0.02)) * exp(-abs(p.y) * 1.5);
  float k = 0.08;
  float t = clamp(0.5 + 0.5 * (h - fg) / k, 0.0, 1.0);
  return mix(fg, h, t) + k * t * (1.0 - t);
}

uniform vec3 uSun;        // direction to the light
uniform vec3 uSunCol;
uniform vec3 uAmbUp;
uniform vec3 uAmbDown;
uniform vec3 uFogCol;
uniform vec3 uFogSun;
uniform vec3 uFogBeta;    // per-channel extinction per km
uniform vec3 uMist;       // density, top height, falloff
uniform vec3 uMistCol;
uniform float uSnow;      // 0 summer, 1 deep winter

float terrainShadow(vec3 p, float jitter) {
  if (uSun.y <= 0.0) return 0.0;
  float res = 1.0, t = 0.03 + 0.04 * jitter;
  for (int i = 0; i < 56; i++) {
    vec3 q = p + uSun * t;
    if (q.y > 3.6 || t > 14.0) break;
    float h = q.y - terrain(q.xz, 6);
    res = min(res, 26.0 * h / t);
    if (res < 0.0) return 0.0;
    t += clamp(h * 0.6, 0.02 + 0.015 * t, 0.7);
  }
  return smoothstep(0.0, 1.0, res);
}

vec3 applyFog(vec3 col, vec3 pos) {
  vec3 cam = vec3(0.0, CAM_Y, 0.0);
  vec3 d = pos - cam; float dist = length(d); vec3 v = d / dist;
  float mu = max(dot(v, uSun), 0.0);
  vec3 ext = exp(-uFogBeta * dist);
  vec3 ins = uFogCol + uFogSun * (0.25 * pow(mu, 4.0) + 0.75 * pow(mu, 24.0));
  col = col * ext + ins * (1.0 - ext);
  // Mist pooled in the valleys: integrate an exponential height profile along the ray.
  if (uMist.x > 0.0) {
    float hf = uMist.z;
    float y0 = cam.y - uMist.y, y1 = pos.y - uMist.y;
    float dy = y1 - y0;
    float od = abs(dy) < 1e-4 ? exp(-y0 / hf) : hf * (exp(-y0 / hf) - exp(-y1 / hf)) / dy;
    float patchy = 0.35 + 1.3 * fbm(pos.xz * vec2(0.9, 0.5) + 3.0, 4);
    float start = smoothstep(0.35, 2.4, dist);
    float f = 1.0 - exp(-uMist.x * od * dist * patchy * start);
    col = mix(col, uMistCol + uFogSun * 0.6 * pow(mu, 10.0), f);
  }
  return col;
}
`;

const FULL_VS = /* glsl */ `#version 300 es
void main() { vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }`;

// Height (and light visibility) of points listed in a texture.
const PROBE_FS =
  COMMON +
  /* glsl */ `
uniform sampler2D uPts; uniform int uMode; out vec4 o;
void main() {
  vec4 p = texelFetch(uPts, ivec2(gl_FragCoord.xy), 0);
  float h = terrain(p.xy, 10);
  float e = 0.012;
  vec2 g = vec2(terrain(p.xy + vec2(e, 0), 8) - terrain(p.xy - vec2(e, 0), 8), terrain(p.xy + vec2(0, e), 8) - terrain(p.xy - vec2(0, e), 8)) / (2.0 * e);
  float s = uMode == 1 ? terrainShadow(vec3(p.x, h + 0.03, p.y), 0.3) : 1.0;
  o = vec4(h, length(g), fbm(p.xy * 2.2 + 40.0, 4), s);
}`;

const GRID_FS =
  COMMON +
  /* glsl */ `
uniform vec2 uGrid; out vec4 o;
vec2 gridPos(vec2 c) {
  float z = 0.02 * pow(22.0 / 0.02, c.y / (uGrid.y - 1.0));
  float t = mix(-0.56, 0.56, c.x / (uGrid.x - 1.0));
  return vec2(t * z, z);
}
void main() { vec2 p = gridPos(floor(gl_FragCoord.xy)); o = vec4(p.x, terrain(p, 12), p.y, 1.0); }`;

const VIEW = /* glsl */ `
uniform vec4 uView; // focal/halfW, focal/halfH, shiftX, shiftY (ndc)
uniform vec2 uJit;
vec4 project(vec3 w) {
  float n = 0.03, f = 40.0, z = w.z;
  vec2 xy = vec2(w.x * uView.x, (w.y - 1.02) * uView.y) + (uView.zw + uJit) * z;
  return vec4(xy, (f + n) / (f - n) * z - 2.0 * f * n / (f - n), z);
}`;

const LAND_VS = /* glsl */ `#version 300 es
precision highp float; precision highp sampler2D;
uniform sampler2D uGridTex; uniform ivec2 uGridI; out vec3 vP;
${VIEW}
void main() {
  int quad = gl_VertexID / 6, k = gl_VertexID % 6;
  ivec2 c = ivec2(quad % (uGridI.x - 1), quad / (uGridI.x - 1));
  ivec2 off[6] = ivec2[6](ivec2(0,0), ivec2(1,0), ivec2(0,1), ivec2(0,1), ivec2(1,0), ivec2(1,1));
  vP = texelFetch(uGridTex, c + off[k], 0).xyz;
  gl_Position = project(vP);
}`;

const LAND_FS =
  COMMON +
  /* glsl */ `
in vec3 vP; uniform float uSeed; out vec4 o;
void main() {
  vec2 p = vP.xz; float dist = length(vP - vec3(0, CAM_Y, 0));
  float e = max(0.0004, dist * 0.00035);
  float h = terrain(p, 13);
  vec3 n = normalize(vec3(terrain(p - vec2(e, 0), 13) - terrain(p + vec2(e, 0), 13), 2.0 * e, terrain(p - vec2(0, e), 13) - terrain(p + vec2(0, e), 13)));
  float eb = 0.05;
  vec3 nb = normalize(vec3(terrain(p - vec2(eb, 0), 7) - terrain(p + vec2(eb, 0), 7), 2.0 * eb, terrain(p - vec2(0, eb), 7) - terrain(p + vec2(0, eb), 7)));
  float conc = clamp(0.5 + (h - 0.25 * (terrain(p + vec2(eb, 0), 7) + terrain(p - vec2(eb, 0), 7) + terrain(p + vec2(0, eb), 7) + terrain(p - vec2(0, eb), 7))) / eb * 1.2, 0.0, 1.0);
  float n1 = fbm(p * 9.0, 5), n2 = fbm(p * 60.0, 4);

  // Rock, scree and meadow.
  vec3 rock = mix(vec3(0.060, 0.052, 0.050), vec3(0.150, 0.128, 0.112), n1);
  rock *= 0.75 + 0.5 * vnoise(vec2(h * 46.0, n1 * 5.0));
  rock = mix(rock, vec3(0.17, 0.095, 0.07), 0.35 * smoothstep(0.5, 0.75, fbm(p * 3.0 + 9.0, 3)));
  vec3 ground = mix(vec3(0.020, 0.026, 0.012), vec3(0.046, 0.048, 0.022), n1);
  ground = mix(ground, rock * 0.6, smoothstep(0.60, 0.42, n.y) * 0.8);
  float alpine = smoothstep(1.34, 1.66, h + 0.25 * (n1 - 0.5));
  vec3 alb = mix(ground, rock, alpine);

  // Snow gathers high up, in hollows and on gentler slopes.
  float line = mix(1.46, -0.6, uSnow);
  float sn = smoothstep(line, line + 0.42, h + 0.62 * (n1 - 0.5) + 0.35 * (0.5 - conc));
  float hold = smoothstep(mix(0.60, 0.40, uSnow), mix(0.80, 0.60, uSnow), mix(n.y, nb.y, 0.45) + 0.10 * (n2 - 0.5) + 0.22 * (0.5 - conc));
  sn *= hold;
  alb = mix(alb, vec3(0.66, 0.69, 0.74), sn);

  alb *= mix(1.0, 0.30, uSnow * smoothstep(1.55, 1.25, h) * smoothstep(0.2, 0.4, dist));

  float jit = fract(uSeed + hash(gl_FragCoord.xy));
  float sh = terrainShadow(vP + vec3(0, 0.004, 0), jit);
  float nl = max(dot(n, uSun), 0.0);
  nl = mix(nl, max(dot(normalize(mix(n, nb, 0.5)), uSun), 0.0), sn * 0.5);
  float ao = mix(0.45, 1.0, conc) * mix(0.7, 1.0, n.y);
  vec3 amb = mix(uAmbDown, uAmbUp, 0.5 + 0.5 * n.y) * ao;
  vec3 col = alb * (uSunCol * nl * sh + amb);
  col += sn * vec3(0.25, 0.4, 0.6) * uAmbUp * 0.10;
  o = vec4(applyFog(col, vP), 1.0);
}`;

const TREE_VS =
  COMMON +
  VIEW +
  /* glsl */ `
layout(location=0) in vec4 aP;   // xyz (height 1), w = material (0 bark, else twig random)
layout(location=1) in vec4 aN;   // normal, w = openness
layout(location=2) in vec4 iP;   // xyz base, w light visibility
layout(location=3) in vec4 iS;   // height, rotation, width, random
uniform int uSteps;
out vec3 vCol; out vec3 vW;
float crown(vec3 q) { // rough density of the cone-shaped crown
  float R = 0.20 * pow(max(1.0 - q.y, 0.0), 0.85);
  return q.y > 0.06 && q.y < 1.0 ? smoothstep(R * 1.05, R * 0.55, length(q.xz)) : 0.0;
}
void main() {
  float c = cos(iS.y), s = sin(iS.y);
  mat2 rot = mat2(c, -s, s, c);
  vec3 l = aP.xyz; l.xz = rot * l.xz;
  vec3 n = aN.xyz; n.xz = rot * n.xz;
  vec3 w = iP.xyz + l * vec3(iS.z, 1.0, iS.z) * iS.x;
  vW = w;
  // Light filtering through the crown.
  vec3 ld = uSun / max(length(uSun), 1e-4);
  float od = 0.0, st = 0.30 / float(uSteps);
  for (int i = 0; i < uSteps; i++) od += crown(l + ld * st * (float(i) + 0.4)) * st;
  float trans = exp(-od * 15.0);
  bool bark = aP.w == 0.0;
  float tint = iS.w;
  vec3 alb = bark ? vec3(0.07, 0.055, 0.045)
    : mix(vec3(0.011, 0.024, 0.013), vec3(0.026, 0.042, 0.016), clamp(tint * 0.8 + 0.5 * (fract(aP.w * 31.0) - 0.5), 0.0, 1.0));
  if (!bark) alb = mix(alb, vec3(0.044, 0.064, 0.030), 0.45 * aN.w * aN.w * fract(aP.w * 31.0));
  float open = aN.w;
  float low = mix(0.20, 1.0, smoothstep(0.0, 0.62, l.y));
  float snow = bark ? 0.0 : uSnow * smoothstep(0.62, 0.95, open * (0.40 + 0.75 * floor(aP.w * 31.0) / 31.0) + 0.16 * n.y);
  // Distant firs get an even dusting; per-branch detail there would only shimmer.
  if (!bark && uSteps < 8) snow = uSnow * 0.50 * smoothstep(0.45, 1.0, open) * smoothstep(0.1, 0.9, l.y + 0.25 * tint) * (0.55 + 0.6 * tint);
  alb = mix(alb, vec3(0.80, 0.84, 0.90), snow * 0.92);
  float mu = max(dot(normalize(w - vec3(0, CAM_Y, 0)), ld), 0.0);
  float diff = mix(0.5 + 0.5 * dot(n, ld), max(dot(n, ld), 0.0), 0.65);
  vec3 sun = uSunCol * iP.w * trans * (diff * mix(0.55, 1.0, low) + (bark ? 0.0 : 0.20 * pow(mu, 12.0) * open));
  vec3 amb = mix(uAmbDown, uAmbUp, 0.5 + 0.5 * n.y) * (0.22 + 1.25 * open * open) * mix(low, 1.0, 0.25);
  vCol = alb * (sun + amb);
  gl_Position = project(w);
}`;
const TREE_FS =
  COMMON +
  /* glsl */ `
in vec3 vCol; in vec3 vW; out vec4 o;
void main() { o = vec4(applyFog(vCol, vW), 1.0); }`;

const SKY = /* glsl */ `
uniform vec3 uZen, uMid, uHor, uGlowA, uGlowB;
uniform float uOver;  // overcast amount
uniform vec3 uOverA, uOverB;
uniform float uStars;
uniform vec4 uMoon;   // ndc x,y, radius px, brightness
uniform vec3 uGlowDir;
vec3 skyGrad(vec3 v) {
  float e = max(v.y, 0.0);
  vec3 c = mix(uHor, uMid, smoothstep(0.0, 0.13, e));
  c = mix(c, uZen, smoothstep(0.08, 0.36, e));
  vec3 g = normalize(uGlowDir);
  float mu = max(dot(v, g), 0.0);
  float band = exp(-e * 9.0);
  c += uGlowA * (0.55 * pow(mu, 10.0) * band + 0.9 * pow(mu, 90.0));
  c += uGlowB * (pow(mu, 900.0) * 0.9 + smoothstep(0.99994, 0.99997, mu) * 7.0);
  return c;
}`;

const SKY_FS =
  COMMON +
  SKY +
  /* glsl */ `
uniform vec4 uViewS; uniform vec2 uRes; uniform vec2 uJitPx; out vec4 o;
float warped(vec2 p) {
  vec2 q = vec2(fbm(p, 5), fbm(p + 7.7, 5));
  return fbm(p + 1.6 * q, 8);
}
void main() {
  vec2 px = gl_FragCoord.xy + uJitPx;
  vec2 ndc = px / uRes * 2.0 - 1.0;
  vec3 v = normalize(vec3((ndc.x - uViewS.z) / uViewS.x, (ndc.y - uViewS.w) / uViewS.y, 1.0));
  vec3 c = skyGrad(v);
  if (uStars > 0.0) {
    vec2 sp = v.xy / v.z * 560.0;
    vec2 id = floor(sp); vec2 f = fract(sp) - 0.5;
    float r = hash(id + 500.0);
    vec2 off = (vec2(hash(id + 91.0), hash(id + 193.0)) - 0.5) * 0.7;
    float b = pow(max((r - 0.955) / 0.045, 0.0), 6.0) * 4.0 + 0.07 * step(0.90, r);
    float star = b * exp(-dot(f - off, f - off) * 95.0);
    vec3 sc = mix(vec3(1.0, 0.82, 0.66), vec3(0.72, 0.84, 1.0), hash(id + 33.0));
    // A faint Milky Way leaning across the frame.
    vec2 mp = v.xy / v.z; mp = mat2(0.80, 0.60, -0.60, 0.80) * (mp - vec2(-0.05, 0.16));
    float mw = exp(-mp.y * mp.y * 180.0) * (0.35 + 1.1 * fbm(mp * 14.0 + 3.0, 6));
    mw *= 1.0 - 0.75 * smoothstep(0.45, 0.65, fbm(mp * vec2(9.0, 20.0) + 8.0, 5)) * exp(-mp.y * mp.y * 900.0);
    c += uStars * smoothstep(0.0, 0.10, v.y) * (star * sc * (0.7 + mw) + mw * vec3(0.016, 0.019, 0.032));
  }
  if (uMoon.w > 0.0) {
    vec2 d = (ndc - uMoon.xy) * uRes * 0.5 / uMoon.z;
    float r = length(d);
    if (r < 1.0) {
      vec3 mn = vec3(d, sqrt(1.0 - r * r));
      float maria = smoothstep(0.42, 0.66, fbm(mn.xy * 1.9 + 12.0, 5));
      float lit = smoothstep(-0.08, 0.35, dot(mn, normalize(vec3(0.75, 0.30, 0.42))));
      c = mix(c, vec3(0.98, 0.95, 0.86) * uMoon.w * (1.0 - 0.45 * maria) * (0.85 + 0.15 * fbm(mn.xy * 14.0, 4)), lit * smoothstep(1.0, 0.975, r));
    }
    c += vec3(0.50, 0.58, 0.75) * uMoon.w * (0.035 / (1.0 + r * r * 0.10) + 0.05 * exp(-r * 0.55));
  }
  if (uOver > 0.0) {
    // Low stratus, flattened by perspective toward the horizon.
    float ey = max(v.y, 0.0) + 0.15;
    vec2 cp = vec2(v.x, 1.0) / ey * vec2(1.15, 0.95) + 3.0;
    float d = warped(cp), d2 = warped(cp + vec2(0.06, -0.10));
    vec3 cl = mix(uOverA, uOverB, smoothstep(0.36, 0.72, d));
    cl *= 1.0 + 1.1 * clamp(d - d2, -0.14, 0.14);
    cl = mix(uHor, cl, smoothstep(0.0, 0.10, v.y));
    c = mix(c, cl, uOver);
  }
  o = vec4(c, 1.0);
}`;

// A wide cloud strip that the site slides sideways. Volumetric: marched through a slab of noise.
const CLOUD_FS =
  COMMON +
  SKY +
  /* glsl */ `
uniform vec2 uRes; uniform float uCover; uniform float uDense; uniform float uElTop; uniform float uSpan; uniform float uHigh; out vec4 o;
float n3(vec3 p) { float z = floor(p.z), f = fract(p.z); f = f * f * (3.0 - 2.0 * f);
  return mix(vnoise(p.xy + z * vec2(37.0, 17.0)), vnoise(p.xy + (z + 1.0) * vec2(37.0, 17.0)), f); }
float fb3(vec3 p, int oct) { float a = 0.5, s = 0.0; for (int i = 0; i < oct; i++) { s += a * n3(p); p = p * 2.07 + vec3(3.1, 7.3, 1.7); a *= 0.5; } return s; }
const float B0 = 2.5, B1 = 4.3;
float dens(vec3 p, int oct) {
  float hh = (p.y - B0) / (B1 - B0);
  if (hh < 0.0 || hh > 1.0) return 0.0;
  float big = fb3(p * vec3(0.16, 0.16, 0.16) + 20.0, 3);
  float d = fb3(p * vec3(0.55, 0.75, 0.55), oct);
  float shape = smoothstep(0.0, 0.10, hh) * smoothstep(1.0, 0.25, hh);
  return clamp((d * 0.62 + big * 0.62) * mix(0.75, 1.0, shape) - (1.0 - uCover) - 0.12 * (1.0 - shape), 0.0, 1.0) * shape;
}
float phase(float mu) { return 0.55 + 0.9 * pow(max(mu, 0.0), 6.0) + 1.6 * pow(max(mu, 0.0), 40.0); }
void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  float el = mix(0.012, uElTop, uv.y); float az = uv.x * uSpan;
  vec3 v = normalize(vec3(sin(az), el, cos(az)));
  // Light is fixed relative to the view, so the strip can slide without its shading going wrong.
  vec3 right = vec3(cos(az), 0.0, -sin(az)), fwd = vec3(sin(az), 0.0, cos(az));
  vec3 ld = normalize(right * uGlowDir.x + vec3(0, 1, 0) * max(uGlowDir.y, 0.10) + fwd * uGlowDir.z);
  float mu = dot(v, ld);
  float t0 = (B0 - 1.0) / v.y, t1 = min((B1 - 1.0) / v.y, t0 + 26.0);
  const int N = 110; float dt = (t1 - t0) / float(N);
  float t = t0 + dt * hash(gl_FragCoord.xy + 7.0);
  float T = 1.0; vec3 L = vec3(0.0); float far = smoothstep(110.0, 34.0, t0);
  for (int i = 0; i < N; i++) {
    vec3 p = v * t + vec3(0.0, 1.0, 0.0);
    float d = dens(p, 7);
    if (d > 0.001) {
      float od = 0.0; for (int j = 1; j <= 7; j++) od += dens(p + ld * 0.09 * float(j * j) * 0.4, 5) * 0.09 * float(j) * 0.8;
      float beer = exp(-od * 9.0 * uDense) + 0.22 * exp(-od * 2.0 * uDense);
      float hh = (p.y - B0) / (B1 - B0);
      vec3 li = uSunCol * beer * phase(mu) * 0.34 + mix(uAmbDown, uAmbUp, 0.35 + 0.65 * hh) * 0.75;
      float a = 1.0 - exp(-d * dt * 7.0 * uDense);
      L += T * a * li; T *= 1.0 - a;
      if (T < 0.01) break;
    }
    t += dt;
  }
  float A = 1.0 - T;
  // Thin high cirrus behind the cumulus.
  vec2 cp = vec2(az * 1.2, 1.0 / (el + 0.07)) * vec2(3.2, 0.55);
  vec2 wq = vec2(fbm(cp, 4), fbm(cp + 4.0, 4));
  float ci = smoothstep(0.50, 0.86, fbm(cp * vec2(1.0, 3.2) + wq * 1.9, 8)) * uHigh * smoothstep(0.03, 0.12, el);
  vec3 cc = uSunCol * 0.24 * phase(mu) + uAmbUp * 0.55;
  L += (1.0 - A) * ci * cc; A += (1.0 - A) * ci;
  far *= smoothstep(1.0, 0.72, uv.y); A *= far; L *= far;
  o = vec4(L, A);
}`;

const POST_FS = /* glsl */ `#version 300 es
precision highp float; precision highp sampler2D;
uniform sampler2D uT; uniform float uExp; uniform float uSat; uniform int uAlpha; uniform vec2 uRes; uniform float uBloom; out vec4 o;
vec3 aces(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
void main() {
  ivec2 c = ivec2(gl_FragCoord.xy);
  vec4 t = texelFetch(uT, c, 0);
  vec3 col = t.rgb; float a = t.a;
  if (uAlpha == 1) col /= max(a, 1e-4);
  if (uBloom > 0.0) {
    vec3 b = vec3(0.0); float w = 0.0;
    for (int i = 0; i < 96; i++) {
      float r = sqrt((float(i) + 0.5) / 96.0) * 0.055 * uRes.y, th = float(i) * 2.39996;
      ivec2 q = clamp(c + ivec2(r * cos(th), r * sin(th)), ivec2(0), ivec2(uRes) - 1);
      float k = exp(-r * r / (uRes.y * uRes.y * 0.0009)); vec3 s = texelFetch(uT, q, 0).rgb;
      b += min(s, vec3(6.0)) * k; w += k;
    }
    col = mix(col, b / w, uBloom);
  }
  col *= uExp;
  col = aces(col);
  float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
  col = max(mix(vec3(l), col, uSat), 0.0);
  col = mix(12.92 * col, 1.055 * pow(col, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, col));
  o = uAlpha == 1 ? vec4(col, a) : vec4(col, 1.0);
}`;

const MASK_FS = /* glsl */ `#version 300 es
precision highp float; out vec4 o; void main() { o = vec4(1.0); }`;

// ---------------------------------------------------------------- trees

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** One conifer of height 1 as a triangle soup: [x y z material, nx ny nz openness] per vertex. */
function makeTree(seed, o) {
  const R = rng(seed);
  const pos = [];
  const nrm = [];
  const norm = (v) => {
    const l = Math.hypot(...v) || 1;
    return [v[0] / l, v[1] / l, v[2] / l];
  };
  const tri = (a, b, c, n, mat, op) => {
    for (const p of [a, b, c]) pos.push(p[0], p[1], p[2], mat);
    const m = norm(n);
    for (let i = 0; i < 3; i++) nrm.push(m[0], m[1], m[2], Array.isArray(op) ? op[i] : op);
  };
  const sides = o.trunk;
  for (let i = 0; i < sides; i++) {
    const a0 = (i / sides) * Math.PI * 2;
    const a1 = ((i + 1) / sides) * Math.PI * 2;
    const r = 0.0085;
    const p0 = [Math.cos(a0) * r, -0.03, Math.sin(a0) * r];
    const p1 = [Math.cos(a1) * r, -0.03, Math.sin(a1) * r];
    tri(p0, p1, [0, 0.99, 0], [Math.cos((a0 + a1) / 2), 0.1, Math.sin((a0 + a1) / 2)], 0, 0.45);
  }
  const lean = 0.8 + R() * 0.35;
  const h0 = 0.05 + R() * 0.1;
  for (let i = 0; i < o.whorls; i++) {
    const f = i / (o.whorls - 1);
    const h = h0 + (0.985 - h0) * Math.pow(f, 0.86);
    const taper = Math.min(1, 0.55 + (h - h0) * 5);
    const rad = 0.215 * Math.pow(1 - h, 0.94) * taper * (0.82 + 0.36 * R()) + 0.0015;
    const tipK = Math.min(1, 0.22 + (1 - h) * 5);
    const n = Math.max(3, Math.round(o.per * (0.55 + 0.45 * (1 - h))));
    const az0 = R() * 6.283;
    for (let b = 0; b < n; b++) {
      if (R() < 0.07) continue;
      const az = az0 + (b / n) * 6.283 + (R() - 0.5) * 0.7;
      const out = [Math.cos(az), 0, Math.sin(az)];
      const side = [-out[2], 0, out[0]];
      const len = rad * (0.68 + 0.5 * R());
      const bm = Math.floor(R() * 31);
      const rise = (-0.62 + 1.35 * h * h) * lean + (R() - 0.5) * 0.22;
      const y0 = h + (R() - 0.5) * 0.012;
      const at = (s) => [
        out[0] * len * s,
        y0 + len * (rise * s + 0.34 * s * s * s - 0.22 * s * (1 - s)),
        out[2] * len * s,
      ];
      if (o.twigs === 0) {
        // Far level of detail: the branch is a couple of leaf-shaped blades.
        const w = len * 0.58;
        const a = at(0.12);
        const m = at(0.62);
        const e = at(1);
        const l = [m[0] + side[0] * w, m[1] - 0.006, m[2] + side[2] * w];
        const r = [m[0] - side[0] * w, m[1] - 0.006, m[2] - side[2] * w];
        const nn = [out[0] * 0.6, 0.65, out[2] * 0.6];
        const mat = (bm + 0.04 + 0.92 * R()) / 31;
        tri(a, l, e, nn, mat, [0.12, 0.75, 1]);
        tri(a, e, r, nn, mat, [0.12, 1, 0.75]);
        continue;
      }
      for (let k = 0; k < o.twigs; k++) {
        const s = 0.14 + 0.86 * ((k + R() * 0.6) / o.twigs);
        const base = at(Math.min(s, 1));
        for (const sg of [-1, 1]) {
          const tl = (len * 0.62 * Math.pow(1 - s * 0.82, 0.9) + 0.004 * tipK) * (0.7 + 0.5 * R());
          const fwd = 0.75 + 0.35 * R();
          const dir = norm([
            out[0] * fwd + side[0] * sg * 0.8,
            rise * 0.45 - 0.16 + (R() - 0.5) * 0.3,
            out[2] * fwd + side[2] * sg * 0.8,
          ]);
          const tip = [
            base[0] + dir[0] * tl,
            base[1] + dir[1] * tl - tl * 0.12,
            base[2] + dir[2] * tl,
          ];
          const mat = (bm + 0.04 + 0.92 * R()) / 31;
          const open0 = Math.min(1, 0.1 + 0.72 * s);
          const open1 = Math.min(1, open0 + 0.3);
          const perp = norm([dir[2], 0, -dir[0]]);
          const nn = [out[0] * 0.55 + (R() - 0.5) * 0.5, 0.7, out[2] * 0.55 + (R() - 0.5) * 0.5];
          if (o.needles === 0) {
            const w = tl * 0.26 + 0.003;
            const mid = [(base[0] + tip[0]) / 2, (base[1] + tip[1]) / 2, (base[2] + tip[2]) / 2];
            tri(base, [mid[0] + perp[0] * w, mid[1], mid[2] + perp[2] * w], tip, nn, mat, [
              open0,
              open1,
              open1,
            ]);
            tri(base, tip, [mid[0] - perp[0] * w, mid[1], mid[2] - perp[2] * w], nn, mat, [
              open0,
              open1,
              open1,
            ]);
            continue;
          }
          const cw = 0.0007;
          tri(
            [base[0] + perp[0] * cw, base[1], base[2] + perp[2] * cw],
            [base[0] - perp[0] * cw, base[1], base[2] - perp[2] * cw],
            tip,
            nn,
            mat,
            [open0 * 0.6, open0 * 0.6, open1 * 0.8],
          );
          const cnt = Math.max(5, Math.round((o.needles * tl) / 0.03));
          for (let q = 0; q < cnt; q++) {
            const u = (q + R() * 0.8) / cnt;
            const c = [
              base[0] + (tip[0] - base[0]) * u,
              base[1] + (tip[1] - base[1]) * u,
              base[2] + (tip[2] - base[2]) * u,
            ];
            const ss = q % 2 ? 1 : -1;
            const nl = 0.0075 * tipK * (0.7 + 0.6 * R()) * (1.1 - 0.45 * u);
            const nd = norm([
              dir[0] * 0.8 + perp[0] * ss,
              dir[1] + 0.25 * (R() - 0.35),
              dir[2] * 0.8 + perp[2] * ss,
            ]);
            const e = [c[0] + nd[0] * nl, c[1] + nd[1] * nl, c[2] + nd[2] * nl];
            const nw = 0.0014;
            const a1 = [c[0] + dir[0] * nw, c[1] + dir[1] * nw + 0.0003, c[2] + dir[2] * nw];
            const a2 = [c[0] - dir[0] * nw, c[1] - dir[1] * nw, c[2] - dir[2] * nw];
            const op = open0 + (open1 - open0) * u;
            tri(a1, e, a2, [nn[0] + nd[0] * 0.4, nn[1], nn[2] + nd[2] * 0.4], mat, [
              op * 0.85,
              op,
              op * 0.85,
            ]);
          }
        }
      }
    }
  }
  return { pos: new Float32Array(pos), nrm: new Float32Array(nrm), count: pos.length / 4 };
}

// ---------------------------------------------------------------- GL plumbing

const cv = document.createElement('canvas');
const gl = cv.getContext('webgl2', {
  antialias: false,
  alpha: true,
  premultipliedAlpha: false,
  preserveDrawingBuffer: true,
  powerPreference: 'high-performance',
});
gl.getExtension('EXT_color_buffer_float');
gl.getExtension('EXT_float_blend');
gl.getExtension('OES_texture_float_linear');

function prog(vs, fs) {
  const p = gl.createProgram();
  for (const [t, src] of [
    [gl.VERTEX_SHADER, vs],
    [gl.FRAGMENT_SHADER, fs],
  ]) {
    const s = gl.createShader(t);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    gl.attachShader(p, s);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const u = {};
  for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
    const a = gl.getActiveUniform(p, i);
    u[a.name] = { loc: gl.getUniformLocation(p, a.name), type: a.type };
  }
  return { p, u };
}
const everywhere = { uDem: 5 };
function use(pr, vals) {
  gl.useProgram(pr.p);
  for (const [k, v] of Object.entries({ ...everywhere, ...vals })) {
    const u = pr.u[k];
    if (!u) continue;
    if (u.type === gl.FLOAT) gl.uniform1f(u.loc, v);
    else if (u.type === gl.INT || u.type === gl.SAMPLER_2D) gl.uniform1i(u.loc, v);
    else if (u.type === gl.INT_VEC2) gl.uniform2iv(u.loc, v);
    else if (u.type === gl.FLOAT_VEC2) gl.uniform2fv(u.loc, v);
    else if (u.type === gl.FLOAT_VEC3) gl.uniform3fv(u.loc, v);
    else if (u.type === gl.FLOAT_VEC4) gl.uniform4fv(u.loc, v);
    else if (u.type === gl.FLOAT_MAT2) gl.uniformMatrix2fv(u.loc, false, v);
  }
}
function tex(w, h, data = null) {
  const t = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, w, h, 0, gl.RGBA, gl.FLOAT, data);
  for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER])
    gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST);
  for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
    gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
  return t;
}
function target(w, h, depth) {
  const t = tex(w, h);
  const f = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, f);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
  if (depth) {
    const d = gl.createRenderbuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER, d);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT32F, w, h);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d);
  }
  return { t, f, w, h };
}
const sync = async () => {
  gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.FLOAT, new Float32Array(4));
  await new Promise((r) => setTimeout(r, 0));
};

const P = {
  probe: prog(FULL_VS, PROBE_FS),
  grid: prog(FULL_VS, GRID_FS),
  land: prog(LAND_VS, LAND_FS),
  tree: prog(TREE_VS, TREE_FS),
  sky: prog(FULL_VS, SKY_FS),
  cloud: prog(FULL_VS, CLOUD_FS),
  post: prog(FULL_VS, POST_FS),
  landMask: prog(LAND_VS, MASK_FS),
  treeMask: prog(TREE_VS, MASK_FS),
};
const emptyVao = gl.createVertexArray();

const GRID = [1700, 2600];
let gridTex;
function buildGrid() {
  const g = target(GRID[0], GRID[1], false);
  gl.viewport(0, 0, ...GRID);
  gl.disable(gl.DEPTH_TEST);
  use(P.grid, { uGrid: GRID });
  gl.bindVertexArray(emptyVao);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  gridTex = g.t;
}

function probe(points, mode, light = {}) {
  const w = 1024;
  const h = Math.ceil(points.length / 4 / w);
  const data = new Float32Array(w * h * 4);
  data.set(points);
  const src = tex(w, h, data);
  const dst = target(w, h, false);
  gl.viewport(0, 0, w, h);
  gl.disable(gl.DEPTH_TEST);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, src);
  use(P.probe, { uPts: 0, uMode: mode, ...light });
  gl.bindVertexArray(emptyVao);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  const out = new Float32Array(w * h * 4);
  gl.readPixels(0, 0, w, h, gl.RGBA, gl.FLOAT, out);
  gl.deleteTexture(src);
  gl.deleteTexture(dst.t);
  gl.deleteFramebuffer(dst.f);
  return out;
}

const LODS = [
  {
    z: [0.085, 0.62],
    variants: 7,
    steps: 8,
    o: { whorls: 58, per: 9, twigs: 12, needles: 9, trunk: 8 },
  },
  {
    z: [0.62, 2.1],
    variants: 5,
    steps: 5,
    o: { whorls: 30, per: 8, twigs: 6, needles: 0, trunk: 3 },
  },
  {
    z: [2.1, 14.5],
    variants: 5,
    steps: 3,
    o: { whorls: 17, per: 6, twigs: 0, needles: 0, trunk: 3 },
  },
];
const batches = [];

function plant() {
  const R = rng(20261216);
  const cand = LODS.map(() => []);
  // Walk outward in rings; spacing grows slowly with distance because far trees hide each other.
  for (let z = 0.085; z < 14.5;) {
    const gap = z < 0.62 ? 0.0125 : Math.min(0.0105 + z * 0.00062, 0.0175);
    const half = z * 0.47 + 0.03;
    for (let x = -half; x < half; x += gap) {
      const px = x + (R() - 0.5) * gap * 1.3;
      const pz = z + (R() - 0.5) * gap * 1.3;
      const lod = LODS.findIndex((l) => pz < l.z[1]);
      if (lod >= 0) cand[lod].push(px, pz, R(), R());
    }
    z += gap * (z < 0.62 ? 1.1 : 1.0);
  }
  LODS.forEach((L, li) => {
    const info = probe(new Float32Array(cand[li]), 0);
    const lists = Array.from({ length: L.variants }, () => ({ p: [], s: [] }));
    for (let i = 0; i < cand[li].length / 4; i++) {
      const [x, z, r1, r2] = cand[li].slice(i * 4, i * 4 + 4);
      const h = info[i * 4];
      const slope = info[i * 4 + 1];
      const pn = info[i * 4 + 2];
      let keep = 1;
      let size = 0.026 + 0.017 * r1;
      if (z < 0.62) {
        // Open the view in the middle and let taller firs frame the sides.
        const u = x / z;
        const edge = Math.min(1, Math.max(0, (Math.abs(u - 0.02) - 0.1) / 0.28));
        keep = z < 0.16 ? 0.04 + 0.8 * edge : 0.75 + 0.2 * edge;
        size = 0.019 + 0.015 * r1 + 0.006 * edge;
      } else {
        const tl = 1.42 + 0.5 * (pn - 0.47);
        const fade = Math.min(1, Math.max(0, (tl - h) / 0.3));
        keep = fade * (slope < 1.7 ? 1 : 0.45) * (pn > 0.27 ? 1 : 0.45);
        size *= 0.55 + 0.45 * fade;
      }
      if (r2 > keep) continue;
      const v = lists[(i * 7 + Math.floor(r1 * 97)) % L.variants];
      v.p.push(x, h - 0.0006, z, 1);
      v.s.push(size, r1 * 63.1, 0.82 + 0.42 * ((r2 * 91.7) % 1), (r1 * 37.3 + pn * 1.3) % 1);
    }
    lists.forEach((l, vi) => {
      if (!l.p.length) return;
      const m = makeTree(1000 * (li + 1) + vi * 17, L.o);
      const vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      const buf = (data, loc, div) => {
        const b = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, b);
        gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, 4, gl.FLOAT, false, 0, 0);
        gl.vertexAttribDivisor(loc, div);
        return b;
      };
      buf(m.pos, 0, 0);
      buf(m.nrm, 1, 0);
      const ip = new Float32Array(l.p);
      const ib = buf(ip, 2, 1);
      buf(new Float32Array(l.s), 3, 1);
      batches.push({ vao, count: m.count, inst: ip.length / 4, ip, ib, lod: li, steps: L.steps });
    });
  });
  return batches.reduce(
    (a, b) => ({ trees: a.trees + b.inst, tris: a.tris + (b.inst * b.count) / 3 }),
    { trees: 0, tris: 0 },
  );
}

function lightTrees(L) {
  for (const b of batches) {
    const pts = new Float32Array(b.ip.length);
    for (let i = 0; i < b.inst; i++) {
      pts[i * 4] = b.ip[i * 4];
      pts[i * 4 + 1] = b.ip[i * 4 + 2];
    }
    const r = probe(pts, 1, L);
    for (let i = 0; i < b.inst; i++) b.ip[i * 4 + 3] = r[i * 4 + 3];
    gl.bindBuffer(gl.ARRAY_BUFFER, b.ib);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, b.ip);
  }
}

// ---------------------------------------------------------------- framing

export const FRAMES = {
  wide: { w: 2240, h: 1260, focal: 2.17, horizon: 0.565, cx: 0 },
  tall: { w: 1080, h: 2100, focal: 1.22, horizon: 0.615, cx: 0.1625 },
};
/** focal is in image heights; horizon is the fraction down the frame where eye level sits. */
function view(fr, scale = 1) {
  const w = Math.round(fr.w * scale);
  const h = Math.round(fr.h * scale);
  const f = fr.focal * h;
  const v = [f / (w / 2), f / (h / 2), 0, 0];
  v[2] = -fr.cx * v[0];
  v[3] = 1 - 2 * fr.horizon;
  return { w, h, v };
}

function drawLand(pr, vw, jit, vals) {
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, gridTex);
  use(pr, { uGridTex: 0, uGridI: GRID, uView: vw.v, uJit: jit, ...vals });
  gl.bindVertexArray(emptyVao);
  gl.drawArrays(gl.TRIANGLES, 0, (GRID[0] - 1) * (GRID[1] - 1) * 6);
}
function drawTrees(pr, vw, jit, vals, filter = () => true) {
  use(pr, { uView: vw.v, uJit: jit, ...vals });
  for (const b of batches) {
    if (!filter(b)) continue;
    gl.uniform1i(pr.u.uSteps?.loc ?? null, b.steps);
    gl.bindVertexArray(b.vao);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, b.count, b.inst);
  }
}

async function accumulate(vw, samples, paint) {
  const acc = target(vw.w, vw.h, false);
  const cur = target(vw.w, vw.h, true);
  const blit = prog(
    FULL_VS,
    `#version 300 es
precision highp float; precision highp sampler2D; uniform sampler2D uT; uniform float uK; out vec4 o;
void main() { o = min(texelFetch(uT, ivec2(gl_FragCoord.xy), 0), vec4(40.0)) * uK; }`,
  );
  gl.bindFramebuffer(gl.FRAMEBUFFER, acc.f);
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);
  for (let s = 0; s < samples; s++) {
    const jx = ((s * 0.7548776662466927 + 0.5) % 1) - 0.5;
    const jy = ((s * 0.5698402909980532 + 0.5) % 1) - 0.5;
    gl.bindFramebuffer(gl.FRAMEBUFFER, cur.f);
    gl.viewport(0, 0, vw.w, vw.h);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    paint([(2 * jx) / vw.w, (2 * jy) / vw.h], [jx, jy], s);
    await sync();
    gl.bindFramebuffer(gl.FRAMEBUFFER, acc.f);
    gl.disable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, cur.t);
    use(blit, { uT: 0, uK: 1 / samples });
    gl.bindVertexArray(emptyVao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.disable(gl.BLEND);
  }
  gl.deleteTexture(cur.t);
  gl.deleteFramebuffer(cur.f);
  return acc;
}
function present(acc, vals) {
  cv.width = acc.w;
  cv.height = acc.h;
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.viewport(0, 0, acc.w, acc.h);
  gl.disable(gl.DEPTH_TEST);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, acc.t);
  use(P.post, { uT: 0, uRes: [acc.w, acc.h], ...vals });
  gl.bindVertexArray(emptyVao);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.deleteTexture(acc.t);
  gl.deleteFramebuffer(acc.f);
  return cv.toDataURL('image/png');
}

/** `bearing` is where the viewer stands, in degrees clockwise from north of the summit. */
export function setup({ w, h, data }, bearing = 300) {
  const t = gl.createTexture();
  gl.activeTexture(gl.TEXTURE5);
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, w, h, 0, gl.RED, gl.FLOAT, data);
  for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER])
    gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR);
  for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
    gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
  gl.activeTexture(gl.TEXTURE0);
  // The summit sits a little right of centre, so the camera heads a little left of it.
  const heading = ((bearing + 180) * Math.PI) / 180 - Math.atan2(1.95, 12.0);
  const [fe, fn] = [Math.sin(heading), Math.cos(heading)];
  everywhere.uDemView = [fn, -fe, fe, fn];
  buildGrid();
  return plant();
}

export async function renderView(frame, L, { samples = 16, scale = 1 } = {}) {
  const vw = view(FRAMES[frame], scale);
  lightTrees(L);
  const acc = await accumulate(vw, samples, (jit, jpx, s) => {
    gl.disable(gl.DEPTH_TEST);
    const moon = L.uMoon ? [...L.uMoon] : [0, 0, 1, 0];
    if (frame === 'tall' && L.moonTall) moon.splice(0, 2, ...L.moonTall);
    moon[2] *= vw.h;
    use(P.sky, { ...L, uMoon: moon, uViewS: vw.v, uRes: [vw.w, vw.h], uJitPx: jpx });
    gl.bindVertexArray(emptyVao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.DEPTH_TEST);
    drawLand(P.land, vw, jit, { ...L, uSeed: s * 0.618 });
    drawTrees(P.tree, vw, jit, L);
  });
  return present(acc, { uExp: L.exposure, uSat: L.saturation, uAlpha: 0, uBloom: L.bloom });
}

/** White where the layer should show: 'sky' = open sky, 'far' = everything behind the near firs. */
export async function renderMask(frame, kind, { samples = 16, scale = 0.5 } = {}) {
  const vw = view(FRAMES[frame], scale);
  const acc = await accumulate(vw, samples, (jit) => {
    gl.enable(gl.DEPTH_TEST);
    if (kind === 'sky') drawLand(P.landMask, vw, jit, {});
    drawTrees(P.treeMask, vw, jit, {}, (b) => kind === 'sky' || b.lod === 0);
  });
  cv.width = acc.w;
  cv.height = acc.h;
  const inv = prog(
    FULL_VS,
    `#version 300 es
precision highp float; precision highp sampler2D; uniform sampler2D uT; out vec4 o;
void main() { o = vec4(vec3(1.0), 1.0 - texelFetch(uT, ivec2(gl_FragCoord.xy), 0).a); }`,
  );
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.viewport(0, 0, acc.w, acc.h);
  gl.disable(gl.DEPTH_TEST);
  gl.bindTexture(gl.TEXTURE_2D, acc.t);
  use(inv, { uT: 0 });
  gl.bindVertexArray(emptyVao);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  return cv.toDataURL('image/png');
}

export async function renderClouds(L, { w = 2600, h = 640 } = {}) {
  const C = L.clouds;
  const acc = target(w, h, false);
  gl.disable(gl.DEPTH_TEST);
  // Slice the work so a single draw never runs long enough to trip the GPU watchdog.
  gl.enable(gl.SCISSOR_TEST);
  for (let x = 0; x < w; x += 200) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, acc.f);
    gl.viewport(0, 0, w, h);
    gl.scissor(x, 0, 200, h);
    use(P.cloud, {
      ...L,
      uRes: [w, h],
      uCover: C.cover,
      uDense: C.dense,
      uHigh: C.high,
      uElTop: 0.33,
      uSpan: 1.25,
    });
    gl.bindVertexArray(emptyVao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    await sync();
  }
  gl.disable(gl.SCISSOR_TEST);
  present(acc, { uExp: L.exposure * (C.gain ?? 1), uSat: L.saturation, uAlpha: 1, uBloom: 0 });
  // Cross-fade the tail of the strip into its head so it tiles without a seam.
  const ov = 420;
  const layer = (sx, sw, dw, from, to) => {
    const c = new OffscreenCanvas(w - ov, h);
    const x = c.getContext('2d');
    x.drawImage(cv, sx, 0, sw, h, 0, 0, dw, h);
    const g = x.createLinearGradient(0, 0, ov, 0);
    g.addColorStop(0, `rgba(0,0,0,${from})`);
    g.addColorStop(1, `rgba(0,0,0,${to})`);
    x.globalCompositeOperation = 'destination-in';
    x.fillStyle = g;
    x.fillRect(0, 0, w - ov, h);
    return c;
  };
  const tile = document.createElement('canvas');
  tile.width = w - ov;
  tile.height = h;
  const x = tile.getContext('2d');
  x.drawImage(layer(0, w - ov, w - ov, 0, 1), 0, 0);
  x.globalCompositeOperation = 'lighter';
  x.drawImage(layer(w - ov, ov, ov, 1, 0), 0, 0);
  return tile.toDataURL('image/png');
}
