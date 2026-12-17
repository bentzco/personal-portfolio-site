// Draws Bigfoot's walk cycle as a strip of frames. Runs inside Chrome (see render-bigfoot.mjs).
// The body is a skeleton of tapered capsules covered in individual hairs; one unit is its height.

const FRAMES = 12;
const YAW = 0.42; // body turned a little toward the camera
const rad = (d) => (d * Math.PI) / 180;

const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const norm = (a) => mul(a, 1 / (Math.hypot(...a) || 1));
const mix = (a, b, t) => a + (b - a) * t;

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A limb swung `deg` forward of straight down, in the walking plane. */
const swing = (from, len, deg, z = 0) =>
  add(from, [Math.sin(rad(deg)) * len, -Math.cos(rad(deg)) * len, z]);

/** Every body part at `t` (0–1) through one stride. +x is forward, +z is toward the camera. */
function pose(t) {
  const parts = [];
  // a→b with radii, hair length, and flat = squash across z.
  const part = (a, b, ra, rb, hair, o = {}) => parts.push({ a, b, ra, rb, hair, ...o });
  const hip = [0, 0.5, 0];
  const bob = Math.cos(t * Math.PI * 4) * 0.006;
  const chest = [0.055, 0.735 + bob, 0];
  const neck = [0.095, 0.835 + bob, 0];

  part([-0.01, 0.5, 0.035], [0.0, 0.6, 0.04], 0.088, 0.092, 0.04);
  part([-0.01, 0.5, -0.035], [0.0, 0.6, -0.04], 0.088, 0.092, 0.04);
  part([0.0, 0.58, 0.04], add(chest, [0, 0, 0.055]), 0.098, 0.105, 0.042);
  part([0.0, 0.58, -0.04], add(chest, [0, 0, -0.055]), 0.098, 0.105, 0.042);
  part(add(chest, [-0.015, 0.045, 0.1]), add(neck, [-0.01, 0.0, 0.02]), 0.07, 0.066, 0.045);
  part(add(chest, [-0.015, 0.045, -0.1]), add(neck, [-0.01, 0.0, -0.02]), 0.07, 0.066, 0.045);

  for (const side of [1, -1]) {
    const p = (t + (side > 0 ? 0 : 0.5)) % 1;
    const c = Math.cos(p * Math.PI * 2);
    const lift = p > 0.5 ? Math.sin((p - 0.5) * Math.PI * 2) : 0;
    const thigh = 8 + 25 * c + lift * 12;
    const shin = thigh - (15 + 46 * lift + (p > 0.35 && p <= 0.5 ? (p - 0.35) * 90 : 0));
    const root = add(hip, [0, 0, 0.062 * side]);
    const knee = swing(root, 0.235, thigh);
    const ankle = swing(knee, 0.215, shin);
    part(root, knee, 0.09, 0.062, 0.038);
    part(knee, ankle, 0.06, 0.042, 0.036);
    // The foot rolls from heel strike to toe-off.
    const pitch = p < 0.12 ? 14 * (1 - p / 0.12) : p > 0.36 ? -34 * Math.sin((p - 0.36) * 4.9) : 0;
    const toe = add(ankle, [Math.cos(rad(pitch)) * 0.115, Math.sin(rad(pitch)) * 0.115 - 0.02, 0]);
    part(add(ankle, [-0.028, -0.014, 0]), toe, 0.036, 0.026, 0.016);

    // Long arms swing against the legs and reach almost to the knee.
    const arm = -4 - 27 * c;
    const shoulder = add(chest, [-0.012, 0.045, 0.142 * side]);
    const elbow = swing(shoulder, 0.205, arm, 0.016 * side);
    const wrist = swing(elbow, 0.195, arm + 20 + 7 * -c);
    part(shoulder, elbow, 0.064, 0.048, 0.044);
    part(elbow, wrist, 0.048, 0.036, 0.046);
    part(wrist, swing(wrist, 0.075, arm + 30), 0.03, 0.022, 0.018);
  }

  // The head is turned to look straight out of the picture.
  const look = 0.95;
  const fwd = [Math.cos(look), 0, Math.sin(look)];
  const right = [-fwd[2], 0, fwd[0]];
  const head = add(neck, [0.03, 0.062, 0.012]);
  const at = (f, u, r) => add(head, add(mul(fwd, f), add([0, u, 0], mul(right, r))));
  part(at(-0.012, 0, 0), at(-0.024, 0.052, 0), 0.066, 0.036, 0.03);
  part(at(0.018, -0.026, 0), at(0.02, -0.05, 0), 0.048, 0.034, 0.034);
  const skin = { skin: true };
  part(at(0.05, 0.016, -0.026), at(0.05, 0.016, 0.026), 0.0155, 0.0155, 0.006, skin);
  part(at(0.047, -0.008, -0.022), at(0.047, -0.008, 0.022), 0.021, 0.021, 0, skin);
  part(at(0.063, 0.006, 0), at(0.072, -0.012, 0), 0.007, 0.0105, 0, skin);
  part(at(0.05, -0.033, -0.013), at(0.05, -0.033, 0.013), 0.0215, 0.0215, 0, skin);
  for (const s of [-1, 1])
    part(at(0.0655, 0.0015, 0.0175 * s), at(0.0655, 0.0015, 0.018 * s), 0.0052, 0.0052, 0, {
      eye: true,
    });
  part(at(0.0715, -0.0375, -0.012), at(0.0715, -0.0375, 0.012), 0.0022, 0.0022, 0, { eye: true });

  // Stand on whichever foot is lowest.
  const low = Math.min(...parts.map((q) => Math.min(q.a[1] - q.ra, q.b[1] - q.rb)));
  for (const q of parts) {
    q.a = add(q.a, [0, -low, 0]);
    q.b = add(q.b, [0, -low, 0]);
  }
  return parts;
}

const DENSITY = 150000; // hairs per unit of area

function build(parts) {
  const pos = [];
  const col = [];
  const nrm = [];
  const put = (p, n, c) => {
    pos.push(...p);
    nrm.push(...n);
    col.push(...c);
  };
  parts.forEach((q, qi) => {
    const R = rng(977 + qi * 131); // the same hairs on every frame
    const axis = sub(q.b, q.a);
    const len = Math.hypot(...axis);
    const d = norm(axis);
    const u = norm(cross(d, Math.abs(d[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1]));
    const v = cross(d, u);
    const total = len + q.ra + q.rb;
    // A point on the surface: s runs from one rounded end to the other.
    const surf = (s, th) => {
      const x = s * total - q.ra;
      const k = Math.min(1, Math.max(0, x / len));
      const r0 = mix(q.ra, q.rb, k);
      const over = x < 0 ? x / q.ra : x > len ? (x - len) / q.rb : 0;
      const ring = Math.sqrt(Math.max(0, 1 - over * over));
      const radial = add(mul(u, Math.cos(th)), mul(v, Math.sin(th)));
      const n = norm(add(mul(radial, ring), mul(d, over)));
      return { p: add(add(q.a, mul(d, k * len)), mul(n, r0)), n };
    };
    const base = q.eye
      ? [0.004, 0.003, 0.003]
      : q.skin
        ? [0.03, 0.02, 0.0155]
        : [0.008, 0.005, 0.0034];
    const NS = 22;
    const NT = 26;
    for (let i = 0; i < NS; i++)
      for (let j = 0; j < NT; j++) {
        const c = [
          [i, j],
          [i + 1, j],
          [i, j + 1],
          [i, j + 1],
          [i + 1, j],
          [i + 1, j + 1],
        ];
        for (const [a, b] of c) {
          const f = surf(a / NS, (b / NT) * Math.PI * 2);
          put(f.p, f.n, [...base, q.eye ? 2 : q.skin ? 1 : 0]);
        }
      }
    if (!q.hair) return;
    const count = Math.round(total * Math.PI * (q.ra + q.rb) * DENSITY);
    for (let i = 0; i < count; i++) {
      const s = R();
      const th = R() * Math.PI * 2;
      const f = surf(s, th);
      const clump = Math.sin(s * 31 + Math.sin(th * 4) * 2.2 + qi) * 0.5 + 0.5;
      const L = q.hair * (0.55 + 0.6 * R()) * (0.75 + 0.5 * clump);
      // Hair lies along the limb and hangs, lifting just off the skin.
      const flow = norm(add(mul(d, len > 0.03 ? 0.55 : 0), [-0.1, -0.85, 0]));
      const tang = norm(sub(flow, mul(f.n, dot(flow, f.n))));
      const jitter = [(R() - 0.5) * 0.5, (R() - 0.5) * 0.3, (R() - 0.5) * 0.5];
      const dir = norm(add(add(tang, mul(f.n, 0.34)), jitter));
      const mid = add(f.p, mul(dir, L * 0.55));
      const tip = add(add(f.p, mul(dir, L)), [0, -L * 0.22, 0]);
      const w = mul(norm(cross(dir, f.n)), 0.00115 * (0.7 + 0.6 * R()));
      const k = 0.65 + 0.7 * R();
      const warm = R();
      const tone = [
        mix(0.021, 0.05, warm) * k,
        mix(0.0125, 0.027, warm) * k,
        mix(0.0078, 0.0145, warm) * k,
      ];
      const n = norm(add(f.n, mul(dir, 0.25)));
      const root = [...mul(tone, 0.28), 0];
      const body = [...mul(tone, 0.85), 0];
      const end = [...mul(tone, 1.35), 0];
      put(add(f.p, w), n, root);
      put(sub(f.p, w), n, root);
      put(add(mid, w), n, body);
      put(add(mid, w), n, body);
      put(sub(f.p, w), n, root);
      put(sub(mid, w), n, body);
      put(add(mid, w), n, body);
      put(sub(mid, w), n, body);
      put(tip, n, end);
    }
  });
  return { pos: new Float32Array(pos), nrm: new Float32Array(nrm), col: new Float32Array(col) };
}

const VS = `#version 300 es
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec4 aC;
uniform mat4 uM; uniform float uYaw; out vec3 vN; out vec4 vC; out vec3 vP;
vec3 turn(vec3 p) { float c = cos(uYaw), s = sin(uYaw); return vec3(c * p.x - s * p.z, p.y, s * p.x + c * p.z); }
void main() { vP = turn(aP); vN = turn(aN); vC = aC; gl_Position = uM * vec4(vP, 1.0); }`;
const DEPTH_FS = `#version 300 es
precision highp float; void main() {}`;
const FS = `#version 300 es
precision highp float; precision highp sampler2DShadow;
in vec3 vN; in vec4 vC; in vec3 vP; out vec4 o;
uniform mat4 uL; uniform sampler2DShadow uS; uniform vec3 uSun;
void main() {
  vec3 n = normalize(vN);
  vec3 l = (uL * vec4(vP, 1.0)).xyz * 0.5 + 0.5;
  float sh = 0.0;
  for (int i = 0; i < 16; i++) {
    float r = sqrt((float(i) + 0.5) / 16.0) * 0.006, t = float(i) * 2.4;
    sh += texture(uS, vec3(l.xy + r * vec2(cos(t), sin(t)), l.z - 0.006));
  }
  sh = mix(0.10, 1.0, sh / 16.0);
  float d = max(dot(n, uSun) * 0.75 + 0.25, 0.0);
  float rim = pow(1.0 - max(n.z, 0.0), 2.6);
  vec3 amb = mix(vec3(0.34, 0.31, 0.26), vec3(0.72, 0.84, 1.05), n.y * 0.5 + 0.5);
  vec3 c = vC.rgb * (vec3(4.6, 4.0, 3.2) * d * sh + amb * 0.95 + vec3(0.9, 1.0, 1.15) * rim * 0.75);
  if (vC.a > 1.5) c += vec3(0.5) * pow(max(dot(reflect(-uSun, n), vec3(0, 0, 1)), 0.0), 24.0);
  else if (vC.a > 0.5) c += vec3(0.05) * pow(max(dot(reflect(-uSun, n), vec3(0, 0, 1)), 0.0), 10.0) * sh;
  c = (c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14);
  o = vec4(pow(clamp(c, 0.0, 1.0), vec3(1.0 / 2.2)), 1.0);
}`;

/** Returns the strip as a PNG data URL. Frames are `w` × `h`, left to right. */
export function renderStrip({ w = 420, h = 480, ss = 4, frames = FRAMES } = {}) {
  const cv = new OffscreenCanvas(w * ss, h * ss);
  const gl = cv.getContext('webgl2', { antialias: true, alpha: true, preserveDrawingBuffer: true });
  const prog = (vs, fs) => {
    const p = gl.createProgram();
    for (const [t, s] of [
      [gl.VERTEX_SHADER, vs],
      [gl.FRAGMENT_SHADER, fs],
    ]) {
      const o = gl.createShader(t);
      gl.shaderSource(o, s);
      gl.compileShader(o);
      if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o));
      gl.attachShader(p, o);
    }
    gl.linkProgram(p);
    return p;
  };
  const main = prog(VS, FS);
  const depth = prog(VS, DEPTH_FS);
  const SM = 2048;
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.DEPTH_COMPONENT32F,
    SM,
    SM,
    0,
    gl.DEPTH_COMPONENT,
    gl.FLOAT,
    null,
  );
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
  const fb = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, tex, 0);

  // Orthographic views: x right, y up, looking down -z. Columns of a 4x4.
  const view = (r, u, f, c, sx, sy) => [
    r[0] * sx, u[0] * sy, -f[0], 0,
    r[1] * sx, u[1] * sy, -f[1], 0,
    r[2] * sx, u[2] * sy, -f[2], 0,
    -dot(r, c) * sx, -dot(u, c) * sy, dot(f, c), 1,
  ]; // prettier-ignore
  const tall = 1.08;
  const cam = view(
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
    [0.03, tall / 2 - 0.035, 0],
    (2 * h) / (w * tall),
    2 / tall,
  );
  const sun = norm([0.45, 0.72, 0.62]);
  const sr = norm(cross([0, 1, 0], sun));
  const su = cross(sun, sr);
  const light = view(sr, su, sun, [0, 0.5, 0], 1.5, 1.5);

  const strip = document.createElement('canvas');
  strip.width = w * frames;
  strip.height = h;
  const out = strip.getContext('2d');
  out.imageSmoothingQuality = 'high';
  const bufs = [0, 1, 2].map(() => gl.createBuffer());
  gl.enable(gl.DEPTH_TEST);
  let hairs = 0;
  for (let i = 0; i < frames; i++) {
    const g = build(pose(i / frames));
    hairs = g.pos.length / 27;
    [g.pos, g.nrm, g.col].forEach((data, k) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, bufs[k]);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(k);
      gl.vertexAttribPointer(k, k === 2 ? 4 : 3, gl.FLOAT, false, 0, 0);
    });
    const n = g.pos.length / 3;
    const draw = (p, m, target, W, H) => {
      gl.useProgram(p);
      gl.bindFramebuffer(gl.FRAMEBUFFER, target);
      gl.viewport(0, 0, W, H);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniformMatrix4fv(gl.getUniformLocation(p, 'uM'), false, m);
      // Positive yaw turns the chest toward the camera.
      gl.uniform1f(gl.getUniformLocation(p, 'uYaw'), YAW);
      gl.uniformMatrix4fv(gl.getUniformLocation(p, 'uL'), false, light);
      gl.uniform3fv(gl.getUniformLocation(p, 'uSun'), sun);
      gl.drawArrays(gl.TRIANGLES, 0, n);
    };
    draw(depth, light, fb, SM, SM);
    draw(main, cam, null, w * ss, h * ss);
    // Halve twice: cleaner than one big reduction.
    let src = cv;
    for (let k = ss / 2; k > 1; k /= 2) {
      const c = new OffscreenCanvas(w * k, h * k);
      const x = c.getContext('2d');
      x.imageSmoothingQuality = 'high';
      x.drawImage(src, 0, 0, w * k, h * k);
      src = c;
    }
    out.drawImage(src, i * w, 0, w, h);
  }
  return { url: strip.toDataURL('image/png'), hairs: Math.round(hairs) };
}
